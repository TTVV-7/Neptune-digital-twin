"""Las Vegas's best-known sights for City Drive, one file each, which stand wherever a place is built
round them from the open map (src/drive-app/city/icon-places.js says where, and which mapped buildings
each takes the place of).

    ~/bl/bin/python scripts/blender/las_vegas.py OUT_DIR [id ...]
    node scripts/pack-ride-art.mjs --light --to drive/public/cities/kit/icons OUT_DIR/*.glb

Each is worked from its own footprint on the open map (metres, y up, +x along the heading
icon-places.js gives it, +z to the right of that), its known height, and what it's known to look like.
No hotel's own name or mark is on any of them.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from usa import (SIDES, TAU, Kit, board, colonnade, cover, curtain, facing, glass, loft, main, mat, middle, mix, oblong, openings, oval, pediment, plain, pyramid, round_head, scaled, sides, strip, swept, upright, write)  # noqa: E402,F401


def lamp(name, tone, power=1.2):
    return mat("lv_lit_" + name, tone, 0.4, 0, tone, power)


def stucco(name, tone):
    return mat("lv_" + name, tone, 0.88)


def roof_():
    return mat("lv_roof", 0xBDB4A4, 0.95)


def banded(k, mats, n, m, at, w, lo=-1.9, hi=1.9, angle=80):
    """A grid of n by m cells whose colours follow w(i, j) in smooth-edged bands, one material each."""
    step = (hi - lo) / len(mats)
    out = [([], [], {}) for _ in mats]
    val = lambda i, j: min(hi - 1e-6, max(lo, w(i, j)))  # noqa: E731

    def cut(poly, level, above):
        res = []
        for a, b in zip(poly, poly[1:] + poly[:1]):
            ina, inb = ((q[3] >= level) == above for q in (a, b))
            if ina:
                res.append(a)
            if ina != inb:
                t = (level - a[3]) / (b[3] - a[3])
                res.append(tuple(mix(x, y, t) for x, y in zip(a[:3], b[:3])) + (level,))
        return res
    for i in range(n):
        for j in range(m):
            c = [at(a, b) + (val(a, b),) for a, b in ((i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j))]
            for tri in ((c[0], c[1], c[2]), (c[0], c[2], c[3])):
                for b in range(int((min(q[3] for q in tri) - lo) / step), int((max(q[3] for q in tri) - lo) / step) + 1):
                    if b >= len(mats):
                        continue
                    poly = cut(list(tri), lo + b * step, True)
                    poly = cut(poly, lo + (b + 1) * step, False) if poly and b < len(mats) - 1 else poly
                    verts, faces, seen = out[b]
                    ids = []
                    for q in poly:
                        key = tuple(round(x, 3) for x in q[:3])
                        if key not in seen:
                            seen[key] = len(verts)
                            verts.append(q[:3])
                        if seen[key] not in ids:
                            ids.append(seen[key])
                    if len(ids) > 2:
                        faces.append(tuple(ids))
    for tone, (verts, faces, _) in zip(mats, out):
        if faces:
            k.add(tone, verts, faces, angle)


def strat_tower():
    # The tallest freestanding tower in the country: three concrete legs that close into a shaft, a round pod of twelve floors, thrill rides and a needle.
    k = Kit()
    pale, pane, red, white, dark = stucco("strat", 0xD9D2C4), glass(0x45606E), mat("lv_red", 0xB8322C, 0.5), mat("lv_white", 0xEFEDE8, 0.6), mat("lv_dark", 0x2D2C2B, 0.9)
    k.turned(pale, [(24.5, 0), (24.5, 9), (25.5, 9.4), (25.5, 10.6), (23, 11)], 40)
    k.turned(pane, [(24.7, 2), (24.7, 7.4)], 40)
    k.turned(mat("lv_roof", 0xBDB4A4, 0.95), [(23.5, 11), (0, 12)], 40)
    rows = [(0, 21, 5.6), (20, 17.4, 5.0), (45, 14, 4.4), (75, 11.2, 3.9), (110, 9.2, 3.5), (150, 7.8, 3.2), (200, 7.0, 3.1), (238, 6.8, 3.1)]
    for i in range(3):
        a = TAU * i / 3 + 0.4
        k.grid(pale, [[(math.cos(a) * (r + ux) - math.sin(a) * uz, y, math.sin(a) * (r + ux) + math.cos(a) * uz) for ux, uz in ((w * 0.5, -w * 0.7), (w * 0.5, w * 0.7), (-w * 1.2, w * 0.5), (-w * 1.2, -w * 0.5))] for y, r, w in rows], True, 30)
    k.turned(pale, [(4.4, 10), (4.4, 240)], 12)
    for y in (45, 75, 110, 150, 200):
        k.turned(pale, [(0.5, y), (rows[[r[0] for r in rows].index(y)][1] + 2.6, y), (rows[[r[0] for r in rows].index(y)][1] + 2.6, y + 2.2), (0.5, y + 2.2)], 18)
    # The pod.
    k.turned(pale, [(7.5, 226), (10, 234), (15.5, 241.5), (15.9, 242.5)], 40)
    y = 242.5
    for r, h, m in ((16.4, 3.6, pane), (17.4, 0.9, white), (17.6, 3.6, pane), (18.6, 0.9, white), (18.7, 3.6, pane), (19.7, 0.9, white), (18.4, 3.4, pane), (19.0, 1.0, white)):
        k.turned(m, [(r - 0.4, y), (r, y), (r, y + h), (r - 0.4, y + h)], 40)
        y += h
    k.turned(pale, [(19.0, y), (17.5, y), (17.5, y - 0.4), (0, y)], 40)
    for i in range(40):
        t = TAU * i / 40
        k.box(white, (0.12, 2.2, 0.12), (math.cos(t) * 18.7, y, math.sin(t) * 18.7))
    k.turned(pane, [(12, y), (12, y + 5), (11, y + 5.2)], 32)
    k.turned(white, [(12.6, y + 5), (12.6, y + 6), (7.4, y + 9), (6.2, y + 16), (5.4, y + 16.4), (0, y + 16.5)], 32)
    # The rides: a drop tower round the needle, and arms that hang over the edge.
    top = y + 16.5
    for i in range(4):
        t = TAU * (i + 0.5) / 4
        k.pipe(white, [(math.cos(t) * 3.0, top, math.sin(t) * 3.0), (math.cos(t) * 1.5, top + 46, math.sin(t) * 1.5)], 0.34, 5)
        for j in range(9):
            u, v = j / 9, (j + 1) / 9
            t2 = TAU * (i + 1.5) / 4
            k.pipe(white, [(math.cos(t) * mix(3, 1.5, u), top + 46 * u, math.sin(t) * mix(3, 1.5, u)), (math.cos(t2) * mix(3, 1.5, v), top + 46 * v, math.sin(t2) * mix(3, 1.5, v))], 0.16, 4)
    for j in range(4):
        k.box(red, (3.6, 1.4, 1.2), (math.cos(TAU * j / 4) * 3.4, top + 20, math.sin(TAU * j / 4) * 3.4))
    k.pipe(white, [(0, top + 46, 0), (0, 350, 0)], [0.9, 0.2], 6)
    k.ball(lamp("red", 0xFF4030, 2), 0.7, (0, 350, 0), (1, 1, 1), 6, 4)
    k.pipe(red, [(10, y + 1, 9), (22, y + 3, 13), (27, y + 1.5, 15)], 0.55, 5)
    k.pipe(red, [(-12, y + 1, 9), (-20, y + 6, 14), (-24, y + 2, 17)], 0.5, 5)
    k.ball(dark, 1.6, (-24, y + 1, 17), (1, 0.6, 1), 8, 5)
    ring = lamp("ring", 0xFF7BD0, 1.4)
    for yy, r in ((242.3, 16.2), (y + 0.1, 19.2)):
        k.pipe(ring, [(math.cos(TAU * i / 48) * r, yy, math.sin(TAU * i / 48) * r) for i in range(49)], 0.16, 4, caps=False)
    return k.node("strat-tower", 10.0, 0.5, 8)


def vegas_eiffel():
    # The Paris hotel's half-size Eiffel Tower, 165 metres, three of its feet through the casino's roof.
    k = Kit()
    iron, deck, pane, gold = mat("lv_eiffel", 0x7A6A58, 0.6, 0.3), mat("lv_eiffeldeck", 0x8C7B66, 0.7), glass(0x4A5A60), lamp("eiffel", 0xFFD98A, 1.2)
    # ( How far its middle line stands from the axis, how wide each leg is, at heights. )
    prof = [(0, 25.0, 10.6), (10, 20.8, 9.4), (20, 17.2, 8.2), (29, 14.4, 7.2), (40, 11.4, 6.0), (50, 9.2, 5.1), (59, 7.6, 4.4), (72, 5.6, 5.4), (90, 4.1, 4.1), (112, 2.9, 2.9), (138, 2.0, 2.0)]
    def corner(i, sx, sz):
        y, r, w = prof[i]
        return [(sx * (r - a * w), y, sz * (r - b * w)) for a, b in ((0, 0), (1, 0), (1, 1), (0, 1))]
    for sx in (-1, 1):
        for sz in (-1, 1):
            for i in range(len(prof) - 1):
                a, b = corner(i, sx, sz), corner(i + 1, sx, sz)
                thick = mix(0.62, 0.24, i / 9)
                for j in range(4 if i < 6 else 1):
                    k.pipe(iron, [a[j], b[j]], thick, 4, caps=False)
                if i < 6:
                    for j in range(4):
                        q = (j + 1) % 4
                        m = [tuple(mix(u, v, 0.5) for u, v in zip(a[n], b[n])) for n in (j, q)]
                        for p0, p1 in ((a[j], m[1]), (m[0], a[q]), (m[0], b[q]), (b[j], m[1]), (b[j], b[q])):
                            k.pipe(iron, [p0, p1], thick * 0.45, 3, caps=False)
            x, z = sx * 19.8, sz * 19.8
            k.box(deck, (12.4, 3.4, 12.4), (x, 0, z), None, 0.94)
    # Above the second floor its four corners are one mast: crossed bars on each face.
    for i in range(6, len(prof) - 1):
        (y0, r0, _), (y1, r1, _) = prof[i], prof[i + 1]
        n = max(1, round((y1 - y0) / (r0 * 1.8)))
        for f in range(n):
            ya, yb, ra, rb = mix(y0, y1, f / n), mix(y0, y1, (f + 1) / n), mix(r0, r1, f / n), mix(r0, r1, (f + 1) / n)
            for ax, az in SIDES:
                A = lambda s, r, y: (ax * r + az * s * r, y, az * r + ax * s * r)  # noqa: E731,B023
                k.pipe(iron, [A(-1, ra, ya), A(1, rb, yb)], 0.13, 3, caps=False)
                k.pipe(iron, [A(1, ra, ya), A(-1, rb, yb)], 0.13, 3, caps=False)
                k.pipe(iron, [A(-1, rb, yb), A(1, rb, yb)], 0.14, 3, caps=False)
    # The arches between its feet, and its floors.
    for ax, az in SIDES:
        F = facing(ax * 16.5, az * 16.5, ax, az)
        G = lambda s, y: F(s, y, (29 - y) * 0.27)  # noqa: E731
        for r in (13.6, 15.4):
            k.pipe(iron, [G(math.cos(math.pi * i / 16) * r, 8 + math.sin(math.pi * i / 16) * r * 1.16) for i in range(17)], 0.34, 4, caps=False)
        for i in range(17):
            t = math.pi * i / 16
            k.pipe(iron, [G(math.cos(t) * 13.6, 8 + math.sin(t) * 13.6 * 1.16), G(math.cos(t) * 15.4, 8 + math.sin(t) * 15.4 * 1.16)], 0.15, 3, caps=False)
    for y, r, h in ((27.4, 17.4, 3.4), (57.6, 9.6, 2.8)):
        sq = oblong(-r, r, -r, r)
        plain(k, deck, sq, y, y + h, deck)
        for F, hh in sides(sq):
            openings(k, pane, F, [((i - 3.5) * hh / 4, hh / 4.6) for i in range(8)], y + 0.9, y + h - 0.5, 0.06)
            strip(k, deck, F, -hh - 0.5, hh + 0.5, y + h, y + h + 0.4, 0.6, -0.4)
            k.pipe(gold, [F(-hh, y + h + 0.6, 0.6), F(hh, y + h + 0.6, 0.6)], 0.12, 4)
        cover(k, deck, sq, y)
    plain(k, deck, oblong(-3.9, 3.9, -3.9, 3.9), 138, 142, deck, 0.6)
    k.turned(deck, [(2.4, 142.6), (2.4, 146), (1.6, 148.5), (0.7, 150)], 12)
    k.pipe(iron, [(0, 150, 0), (0, 165, 0)], [0.5, 0.12], 5)
    for sx in (-1, 1):
        for sz in (-1, 1):
            k.pipe(gold, [(sx * (r + 0.4), y, sz * (r + 0.4)) for y, r, _ in prof], 0.12, 3, caps=False)
    return k.node("vegas-eiffel", 6.0, 0.55, 7)


def paris_balloon():
    # A Montgolfier's balloon in blue and gold, all lit, standing on the Strip.
    k = Kit()
    blue, gold, bulb, base = mat("lv_balloon", 0x2C4FA8, 0.45, 0, 0x2C4FA8, 0.35), mat("lv_gold", 0xD9A93C, 0.35, 0.6), lamp("bulbs", 0xFFE0A0, 1.6), stucco("balloonbase", 0xE6D9BC)
    r, c = 13.6, 29.5
    k.turned(blue, [(math.sin(t) * r * (1 if t < 1.7 else 1 - (t - 1.7) * 0.12), c + math.cos(t) * r * (1 if t < 1.6 else 1.12)) for t in (mix(0.01, 2.62, i / 18) for i in range(19))], 32)
    for t, w in ((0.42, 0.5), (1.12, 0.8), (1.62, 1.0), (2.15, 0.6)):
        a, y = math.sin(t) * r * 1.015, c + math.cos(t) * r * (1 if t < 1.6 else 1.12)
        k.turned(gold, [(a - 0.3, y - w), (a + 0.12, y - w * 0.7), (a + 0.12, y + w * 0.7), (a - 0.3, y + w)], 32)
        for i in range(36):
            q = TAU * i / 36
            k.ball(bulb, 0.16, (math.cos(q) * (a + 0.2), y, math.sin(q) * (a + 0.2)), (1, 1, 1), 4, 3)
    for i in range(12):
        q = TAU * i / 12
        k.pipe(gold, [(math.cos(q) * math.sin(t) * r * 1.01, c + math.cos(t) * r * (1 if t < 1.6 else 1.12) * 1.01, math.sin(q) * math.sin(t) * r * 1.01) for t in (0.44, 0.7, 0.95, 1.1)], 0.16, 4)
        # Swags, and a gilt sun between each pair.
        k.pipe(gold, [(math.cos(q + u) * r * 1.0, c + 0.6 - 2.2 * math.sin(math.pi * (u / (TAU / 12))), math.sin(q + u) * r * 1.0) for u in (0.001, 0.13, 0.26, 0.39, 0.52)], 0.24, 4)
        p = q + TAU / 24
        k.ball(gold, 1.2, (math.cos(p) * r * 0.9, c + 6.4, math.sin(p) * r * 0.9), (0.4, 1, 1) if abs(math.cos(p)) > 0.7 else (1, 1, 0.4), 8, 6)
        k.pipe(gold, [(math.cos(q) * 7, 17.4, math.sin(q) * 7), (math.cos(q) * 6, 11, math.sin(q) * 6)], 0.1, 3)
    k.turned(gold, [(6.6, 9.4), (7.0, 10), (7.0, 11.8), (6.6, 12)], 24)
    k.turned(base, [(10.4, 0), (10.4, 7.2), (11, 7.6), (11, 8.6), (8, 9.2), (6.8, 9.6), (0, 9.7)], 32)
    k.turned(lamp("screen", 0x7AA8FF, 0.9), [(10.5, 2.4), (10.5, 6.6)], 32)
    return k.node("paris-balloon", 6.0, 0.55, 9)


def mansard(k, stone, slate, pane, pts, y0, y1, y2, bay=3.4):
    curtain(k, stone, pane, pts, y0, y1, 3.3, bay, 0.36, 0.2, 1.2, 0.35, slate, 0.8)
    c = middle(pts)
    inner = scaled(pts, 0.93, c)
    for i in range(len(pts)):
        a, b, p, q = pts[i], pts[(i + 1) % len(pts)], inner[(i + 1) % len(pts)], inner[i]
        k.poly(slate, (a[0], y1 + 0.6, a[1]), (b[0], y1 + 0.6, b[1]), (p[0], y2, p[1]), (q[0], y2, q[1]))
    cover(k, slate, inner, y2)


def paris_hotel():
    # The hotel behind it, after the Hotel de Ville: cream stone, three wings, a blue mansard roof with dormers.
    k = Kit()
    stone, slate, pane, trim = stucco("parisstone", 0xE4D3AE), mat("lv_slate", 0x44618C, 0.6), glass(0x4A5A60), stucco("paristrim", 0xF0E6CC)
    plan = [(61.5, -49.5), (18, -6.5), (18, 3), (62.5, 47.5), (48.5, 62.5), (5, 19), (-4, 19), (-48, 62), (-62.5, 47.5), (-19, 4.5), (-19, -5), (-61.5, -48), (-47.5, -62), (-5, -19), (4, -19), (48.5, -62.5)]
    mansard(k, stone, slate, pane, plan, 0, 108, 118)
    for F, h in sides(plan):
        for y in (12, 60, 104):
            strip(k, trim, F, -h, h, y, y + 1.1, 0.7)
        n = round(h / 3.4)
        for i in range(n):
            s = mix(-h, h, (i + 0.5) / n)
            k.box(trim, (2.2, 3.4, 2.4), (s, 109, -0.9), F)
            openings(k, pane, F, [(s, 1.3)], 109.6, 111.8, 0.34)
    for x, z in ((0, 0), (52, 52), (52, -52), (-52, 52), (-52, -52)):
        k.turned(slate, [(8.5, 116), (7.4, 121), (4, 125), (0.4, 127), (0.1, 133)], 4, (x, 0, z), turn=TAU / 8)
    return k.node("paris-hotel", 9.0, 0.5, 8)


def bellagio():
    # Cream stucco and Tuscan tiles in three great wings, thirty-six floors, curved to look over their lake; a cupola in the middle.
    k = Kit()
    wall_, trim, tile, pane, green = stucco("bella", 0xE9D6B0), stucco("bellatrim", 0xF4E9D0), mat("lv_tile", 0xB07A5A, 0.85), glass(0x53636A), mat("lv_verd", 0x7C9A8A, 0.55, 0.2)
    plan = [(10, 50), (5, 56), (-1.5, 57), (-8, 54), (-10.5, 48.5), (-59.5, 59), (-107, 80.5), (-118, 56.5), (-68.5, 34.5), (-13, 22.5), (-13.5, -80.5), (13.5, -80), (14, 22.5), (68, 34.5), (118, 56.5), (107, 80), (58.5, 59.5), (10.5, 48.5)]
    curtain(k, wall_, pane, plan, 0, 126, 3.5, 3.6, 0.36, 0.22, 1.3, 0.4, tile, 0.8)
    for F, h in sides(plan):
        if h < 6:
            continue
        for y, d in ((16, 0.9), (112, 0.9), (125.4, 1.8)):
            strip(k, trim, F, -h - 0.6, h + 0.6, y, y + 1.3, d)
        n = max(1, round(h / 9))
        for i in range(n + 1):
            upright(k, trim, F, mix(-h, h, i / n), 0, 126, 2.6, 0.9)
    # Shallow tiled roofs over the ends and the middle.
    for x, z, t in ((112, 68, math.atan2(24, 49)), (-112, 68, math.atan2(24, -49)), (0, -76, math.pi / 2)):
        c, s = math.cos(t), math.sin(t)
        sq = [(x + a * 15 * c - b * 15 * s, z + a * 15 * s + b * 15 * c) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        pyramid(k, tile, sq, 126.8, 134)
    k.turned(wall_, [(13, 126), (13, 138), (14, 138.6), (14, 139.6)], 8, (0, 0, 40), turn=TAU / 16)
    for i in range(8):
        t = TAU * i / 8
        round_head(k, pane, facing(math.cos(t) * 12.05, 40 + math.sin(t) * 12.05, math.cos(t), math.sin(t)), 0, 2.4, 128.5, 134, 0.08, 6, trim, 0.5, 0.4)
    k.turned(green, [(12.6, 139.6), (11.6, 143.6), (8.4, 147.4), (4, 149.4), (2.2, 149.8), (2.2, 152.4), (1.2, 153.4), (0.1, 157)], 24, (0, 0, 40))
    return k.node("bellagio-hotel", 10.0, 0.5, 8)


def bellagio_fountains():
    # The dance in the lake: an arc of a hundred jets as long as three football fields, and three rings behind it.
    k = Kit()
    foam, mist = mat("lv_foam", 0xF6FBFC, 0.6, 0, 0xE8F4F8, 0.3), mat("lv_mist", 0xDDEBF0, 0.8, 0, 0xDDEBF0, 0.2, 0.5)

    def jet(x, z, tall, r, lean=(0, 0)):
        rows = [(0, 0.5), (0.35, 0.36), (0.7, 0.5), (0.88, 0.95), (0.97, 0.8), (1.0, 0.15)]
        k.grid(foam, [[(x + lean[0] * q * q * tall + math.cos(TAU * i / 6) * r * w, 0.1 + tall * q, z + lean[1] * q * q * tall + math.sin(TAU * i / 6) * r * w) for i in range(6)] for q, w in rows], True, 70)
        k.turned(mist, [(r * 1.1, 0.3), (r * 2.2, 0.6), (r * 2.6, tall * 0.08), (r * 1.2, tall * 0.18)], 7, (x + 0.4, 0, z))
    n = 46
    for i in range(n):
        u = mix(-1, 1, i / (n - 1))
        x, z = 18 - 40 * u * u, u * 112
        jet(x, z, 17 + 11 * abs(math.sin(u * 7.5)) + (18 if i % 9 == 4 else 0), 0.75)
    for cz, r, tall in ((0, 17, 26), (-52, 12, 20), (52, 12, 20)):
        m = 16
        for i in range(m):
            t = TAU * i / m
            jet(-10 + math.cos(t) * r, cz + math.sin(t) * r, tall * 0.62, 0.55, (-math.cos(t) * 0.35, -math.sin(t) * 0.35))
        jet(-10, cz, tall * 2.1, 1.35)
    return k.node("bellagio-fountains", 5.0, 0.7, 6)


def lady(k, m, at, tall, gold):
    """A robed figure with a torch, her right arm up, facing +x: after the one in New York's harbour."""
    x, y, z = at
    u = tall / 46.0
    P = lambda a, b, c: (x + a * u, y + b * u, z + c * u)  # noqa: E731
    rows = [(0, 5.4, 6.0, 0), (3, 5.0, 5.7, 0), (10, 4.3, 5.0, 0), (18, 3.9, 4.6, 0.1), (24, 3.5, 4.4, 0.2), (28, 3.2, 4.6, 0.2), (31, 2.5, 4.2, 0.2), (32.6, 1.4, 1.9, 0.2), (34, 1.2, 1.3, 0.3)]
    k.grid(m, [[P(c + math.cos(TAU * i / 28) * a * (1 + 0.05 * math.sin(i * 2.7 + b * 0.05)), b, math.sin(TAU * i / 28) * w * (1 + 0.05 * math.sin(i * 2.7 + b * 0.05))) for i in range(28)] for b, a, w, c in rows], True, 60)
    k.ball(m, 2.1 * u, P(0.5, 36.4, 0), (1, 1.25, 0.95), 12, 9)
    k.turned(m, [(2.3 * u, 0), (2.7 * u, 0.5 * u), (2.6 * u, 1.3 * u), (2.0 * u, 1.4 * u)], 14, P(0.3, 37.4, 0))
    for i in range(7):
        t = math.pi * (i / 6 - 0.5) * 1.25
        k.pipe(m, [P(0.3 + math.cos(t) * 1.9 * 0.5, 38.8 + math.cos(t) * 0.9, math.sin(t) * 2.1), P(0.3 + math.cos(t) * 2.6 * 0.6, 40.2 + math.cos(t) * 2.4, math.sin(t) * 5.4)], [0.36 * u, 0.06 * u], 4)
    # ( Her right is toward +z. )
    k.pipe(m, [P(0.2, 30, 3.4), P(0.3, 34.5, 5.2), P(0.4, 40, 5.4), P(0.6, 43.4, 5.0)], [1.9 * u, 1.6 * u, 1.05 * u, 0.7 * u], 8)
    k.turned(m, [(0.4 * u, 0), (0.5 * u, 1.6 * u), (1.5 * u, 2.2 * u), (1.5 * u, 2.7 * u), (0.8 * u, 2.8 * u)], 10, P(0.6, 43, 5.0))
    k.turned(gold, [(0.8 * u, 0), (1.1 * u, 0.8 * u), (0.7 * u, 1.9 * u), (0.05, 3.2 * u)], 8, P(0.6, 45.8, 5.0))
    k.pipe(m, [P(0.2, 30.4, -3.6), P(1.6, 26.5, -5.0), P(3.6, 25.2, -4.2)], [1.6 * u, 1.35 * u, 0.8 * u], 8)
    k.grid(m, [[P(a, b, c) for a, b, c in ((2.4, 22.6, -5.6), (4.6, 22.6, -3.0))], [P(a, b, c) for a, b, c in ((2.0, 29.2, -5.9), (4.2, 29.2, -3.3))]], angle=20)
    k.box(m, (1.0 * u, 6.6 * u, 3.3 * u), P(3.1, 22.6, -4.6))


def ny_ny():
    # A whole skyline at a third of its size: a dozen towers in one hotel, the Statue of Liberty on the corner, and a red roller coaster round it all.
    k = Kit()
    pane, roof, steel = glass(0x55666E), roof_(), mat("lv_steel", 0xC9CDCF, 0.3, 0.6)
    tones = {"cream": 0xDDCDAE, "grey": 0xB9B5AB, "red": 0xA55A46, "tan": 0xC29F78, "green": 0x7E9C90, "white": 0xE8E4DA, "brown": 0x8A6450}
    M = lambda t: stucco("ny" + t, tones[t])  # noqa: E731
    base = [(-84.5, 54), (-60, 46), (-36, 23), (-29.5, 24), (-29.5, 5.5), (-60, 7), (-72, 2.5), (-72, -19.5), (-59.5, -23.5), (-29.5, -23.5), (-29, -51.5), (-37.5, -59.5), (-36.5, -93.5), (-26, -104), (-2, -79), (17, -66), (39, -59), (50, -88), (68, -85.5), (84.5, -68.5), (84.5, 91), (56, 90), (30, 88), (-4, 90), (-50, 88), (-84, 88)]
    curtain(k, M("cream"), pane, base, 0, 15, 5, 5.5, 0.4, 0.3, 1.4, 0.5, roof, 1.6)

    def tower(cx, cz, half, tones_, tops, y0=15, bay=2.6):
        d = lambda r: [(cx, cz - r * 1.414), (cx + r * 1.414, cz), (cx, cz + r * 1.414), (cx - r * 1.414, cz)]  # noqa: E731
        y = y0
        for q, y1 in tops:
            curtain(k, M(tones_), pane, d(half * q), y, y1, 3.3, bay, 0.32, 0.2, 1.05, 0.4, roof, 1.0)
            y = y1
        return y, d
    # The Empire State, to its mast.
    y, d = tower(2, -55, 12, "grey", ((1, 118), (0.8, 134), (0.55, 142)))
    k.turned(steel, [(3.4, 142), (3.0, 150), (2.2, 152), (1.2, 153), (0.3, 156), (0.1, 163)], 12, (2, 0, -55))
    # The Chrysler: arches of steel stacked to a needle.
    y, d = tower(-24, -59, 10.5, "white", ((1, 104), (0.78, 118)))
    for i in range(6):
        r = 8.2 * (1 - i / 6.6)
        k.turned(steel, [(r * 1.38, 119 + i * 3.4), (r * 1.3, 121.6 + i * 3.4), (r * 1.12, 122.6 + i * 3.4)], 4, (-24, 0, -59))
        for ax, az in ((1, 1), (-1, 1), (1, -1), (-1, -1)):
            F = facing(-24 + ax * r * 0.68, -59 + az * r * 0.68, ax * 0.7071, az * 0.7071)
            round_head(k, steel, F, 0, r * 0.62, 119 + i * 3.4, 121.4 + i * 3.4, 0.12, 8)
    k.pipe(steel, [(-24, 139, -59), (-24, 158, -59)], [1.2, 0.08], 6)
    tower(23.5, -43.5, 10.6, "tan", ((1, 122), (0.7, 132)))
    tower(35, -27, 10.2, "red", ((1, 108), (0.75, 116)))
    y, d = tower(55, -25, 9.6, "cream", ((1, 96),))
    pyramid(k, M("green"), d(9.4), 97, 109)
    tower(57, -7, 9, "brown", ((1, 82), (0.7, 89)))
    curtain(k, M("white"), pane, oblong(68.5, 85, -28, 0.5), 15, 88, 3.4, 2.4, 0.2, 0.2, 0.8, 0.5, roof, 1.0)
    curtain(k, M("tan"), pane, oblong(60, 84, 10, 40), 15, 42, 3.6, 3, 0.36, 0.2, 1.2, 0.4, roof, 1.6)
    curtain(k, M("red"), pane, oblong(20, 52, 40, 82), 15, 34, 3.6, 3, 0.36, 0.2, 1.2, 0.4, roof, 1.6)
    curtain(k, M("brown"), pane, oblong(-20, 14, 46, 84), 15, 29, 3.6, 3, 0.36, 0.2, 1.2, 0.4, roof, 1.6)
    # The lady on the corner, on her star-shaped fort, in a harbour of her own.
    lx, lz = -70, 116
    fort, green, flame = stucco("fort", 0xC8BA9C), mat("lv_copper", 0x79AE98, 0.6, 0.1), lamp("torch", 0xFFC55A, 1.6)
    plain(k, fort, [(lx + math.cos(TAU * i / 16) * (13 if i % 2 else 9.4), lz + math.sin(TAU * i / 16) * (13 if i % 2 else 9.4)) for i in range(16)], 0, 4)
    plain(k, fort, oblong(lx - 5.6, lx + 5.6, lz - 5.6, lz + 5.6), 4, 14, fort, 0.8)
    m = k.mark()
    lady(k, green, (0, 14.6, 0), 33, flame)
    # ( She looks south-east across the crossing: +x is north here. )
    a = math.radians(135)
    c, s = math.cos(a), math.sin(a)
    k.bent(m, lambda x, y, z: (lx + x * c - z * s, y, lz + x * s + z * c))
    # The coaster: red track on red legs, a climb, a drop, a loop.
    red = mat("lv_coaster", 0xC43A2E, 0.45)
    pts = [(84, 26, 62), (88, 34, 30), (90, 50, -10), (90, 64, -50), (84, 66, -72), (66, 60, -84), (56, 30, -82), (60, 24, -60), (78, 40, -46), (92, 44, -20), (94, 24, 16), (92, 18, 50), (84, 22, 84), (62, 30, 98), (34, 40, 99), (12, 26, 98), (-6, 20, 98), (-22, 34, 99), (-32, 24, 97), (-52, 19, 94), (-76, 24, 82), (-86, 30, 62), (-80, 24, 40), (-60, 20, 34), (-34, 20, 44), (-10, 22, 92), (30, 24, 94), (66, 24, 92), (84, 26, 62)]
    line = []
    for i in range(len(pts) - 1):
        p0, p1, p2, p3 = pts[max(0, i - 1)], pts[i], pts[i + 1], pts[min(len(pts) - 1, i + 2)]
        for j in range(6):
            t = j / 6
            line.append(tuple(0.5 * (2 * b + (c2 - a2) * t + (2 * a2 - 5 * b + 4 * c2 - d2) * t * t + (3 * b - a2 - 3 * c2 + d2) * t ** 3) for a2, b, c2, d2 in zip(p0, p1, p2, p3)))
    line.append(pts[-1])
    k.pipe(red, line, 0.55, 5, caps=False)
    for o in (-0.75, 0.75):
        k.pipe(red, [(x, y2 + 1.0, z + o) for x, y2, z in line], 0.2, 4, caps=False)
    for x, y2, z in line[::4]:
        k.pipe(red, [(x, 0, z), (x, y2, z)], 0.36, 5, caps=False)
    for i in range(5):
        x, y2, z = line[66 + i * 1]
        k.box(mat("lv_cab", 0xF0C23C, 0.4), (2.2, 1.5, 2.6), (x, y2 + 1.2, z))
    return k.node("new-york-hotel", 9.0, 0.5, 7)


def campanile():
    # St Mark's bell tower at full height nearly, brick, a white belfry, a green spire and a gold angel.
    k = Kit()
    brick, white, green, gold, dark = mat("lv_brick", 0xB0694E, 0.92), stucco("istria", 0xEDE6D6), mat("lv_verd2", 0x6F9A86, 0.55, 0.15), mat("lv_gold", 0xD9A93C, 0.3, 0.75), mat("lv_dark", 0x2D2C2B, 0.9)
    a = 6.4
    plain(k, white, oblong(-8.4, 8.4, -8.4, 8.4), 0, 3, white, 0.4)
    plain(k, brick, oblong(-a, a, -a, a), 3, 54, white)
    for ax, az in SIDES:
        F = facing(ax * a, az * a, ax, az)
        for s in (-a + 0.8, -a * 0.33, a * 0.33, a - 0.8):
            upright(k, brick, F, s, 3, 50, 1.3, 0.5)
        for s in (-a * 0.62, 0, a * 0.62):
            round_head(k, brick, F, s, 1.2, 46, 50, 0.3, 6, brick, 0.4, 0.5)
        for i in range(6):
            openings(k, dark, F, [(0, 0.8)], 8 + i * 7, 10.2 + i * 7)
        strip(k, white, F, -a - 0.8, a + 0.8, 53, 55, 1.0, -0.5)
        # The belfry: four arches a side.
        plain(k, white, [(F(s, 0, d)[0], F(s, 0, d)[2]) for s, d in ((-a, 0), (a, 0), (a, -0.4), (-a, -0.4))], 55, 64, white)
        for i in range(4):
            round_head(k, dark, F, (i - 1.5) * 2.9, 1.05, 56.4, 60.6, 0.06, 8, white, 0.32, 0.35)
        strip(k, white, F, -a - 1, a + 1, 64, 65.4, 1.2, -0.5)
    b = 5.9
    plain(k, brick, oblong(-b, b, -b, b), 65, 73, white, 0.8, white)
    for ax, az in SIDES:
        F = facing(ax * b, az * b, ax, az)
        k.box(white, (3.4, 2.4, 0.3), (0, 68, 0.1), F)
        for s in (-1.2, 1.2):
            k.ball(white, 0.7, F(s, 69.2, 0.3), (1, 1, 1), 6, 5)
    pyramid(k, green, oblong(-b + 0.3, b - 0.3, -b + 0.3, b - 0.3), 73.8, 91)
    k.turned(gold, [(0.5, 90), (0.9, 91), (0.6, 92.4), (0.75, 94), (0.3, 95), (0.35, 95.6), (0.05, 96)], 8)
    for s in (-1, 1):
        k.pipe(gold, [(0, 93.6, s * 0.4), (-0.6, 95.2, s * 1.5), (-0.8, 93.6, s * 1.9)], [0.3, 0.25, 0.08], 5)
    return k.node("campanile", 6.0, 0.5, 10)


def roman(name, long, wide, tall):
    """One of Caesars' white towers: giant half columns, a temple's front on each end and along its roof."""
    k = Kit()
    white, trim, pane, roof = stucco("roman", 0xECE6D8), stucco("romantrim", 0xF7F3E9), glass(0x4F626B), roof_()
    a, b = long / 2, wide / 2
    plan = oblong(-a, a, -b, b)
    curtain(k, white, pane, plan, 0, tall - 14, 3.5, 3.5, 0.32, 0.2, 1.0, 0.35, roof, 0.6)
    plain(k, white, plan, tall - 14, tall - 6, roof, 1.6, trim)
    for F, h in sides(plan):
        for y, d in ((14, 1.2), (tall - 14.4, 1.4)):
            strip(k, trim, F, -h - 1, h + 1, y, y + 1.8, d)
        n = max(2, round(h / 8))
        for i in range(n + 1):
            s = mix(-h + 1.2, h - 1.2, i / n)
            upright(k, trim, F, s, 15.8, tall - 14.4, 2.2, 1.1)
            k.box(trim, (3.4, 2.6, 1.8), (s, tall - 17.4, 0.6), F, 1.25)
            for q in (-0.6, 0.6):
                upright(k, white, F, s + q, 16, tall - 18, 0.35, 1.35)
        w = min(h, 24)
        for c in ((0,) if h < 30 else (-h + w, 0, h - w) if h > 60 else (0,)):
            pediment(k, trim, F, c - w, c + w, tall - 4.6, w * 0.32, -8, 1.8, white)
    return k.node(name, 10.0, 0.52, 8)


def caesars_augustus():
    return roman("caesars-augustus", 34, 141, 176 / 1.32)


def caesars_palace_tower():
    return roman("caesars-tower", 30, 163, 133)


def caesars_octavius():
    return roman("caesars-octavius", 34, 115, 110)


def curved(name, plan, tall, tone, pane_tone, cap):
    k = Kit()
    bar, pane, pale, top = mat("lv_wynnbar", 0xE8D9BE, 0.6), mat("lv_bronze", pane_tone, 0.2, 0.45), stucco("wynnpale", 0xE9DCC4), mat("lv_wynntop", tone, 0.3, 0.6)
    curtain(k, bar, pane, plan, 0, tall, 3.75, 3.6, 0.13, 0.12, 0, 0, top, 1.4)
    for F, h in sides(plan):
        c = max(1, round(2 * h / 3.6))
        for i in range(c + 1):
            upright(k, top, F, mix(-h, h, i / c), 0, tall, 0.12, 0.14)
        strip(k, pale, F, -h, h, 0, 12, 0.6)
        strip(k, top, F, -h, h, tall - cap, tall - cap + 1.0, 0.5)
    k.box(top, (12, 5, 60), (0, tall + 0.4, 0))
    return k.node(name, 11.0, 0.55, 8)


def wynn_tower():
    # A curved blade of bronze glass and cream lines.
    return curved("wynn-tower", [(-19, 95), (-7.5, 65), (-2.5, 44), (0.5, 23), (2, 0.5), (1, -21.5), (-2, -42.5), (-7.5, -64), (-24, -105), (-18.5, -109), (-3, -115.5), (7, -93.5), (15.5, -70), (19.5, -56), (23.5, -23.5), (24.5, -12.5), (23.5, 24), (20.5, 47.5), (13, 77.5), (3.5, 102), (-4, 115.5), (-20, 110.5), (-24.5, 105)], 187, 0xB98356, 0xD69A5C, 11)


def encore_tower():
    return curved("encore-tower", [(2.5, -84.5), (13, -85.5), (21, -78.5), (12.5, -49), (8, -23.5), (6.5, 0), (9, 36), (11.5, 51), (15, 61.5), (21.5, 78), (11.5, 87.5), (-4.5, 87.5), (-16.5, 49), (-21.5, 22.5), (-21.5, 0.5), (-17.5, -41), (-11.5, -66), (-5, -88)], 192, 0xB98356, 0xD69A5C, 11)


def mandalay_bay():
    # Three wings of gold glass at the Strip's south end. (There's real gold in it.)
    k = Kit()
    gold, bar, pale, roof = mat("lv_goldglass", 0xF2BE58, 0.2, 0.45), mat("lv_mandbar", 0xEFE3C6, 0.6), stucco("mandpale", 0xE8DBBE), roof_()
    plan = [(72, -92.5), (79.5, -87.5), (80.5, -81), (41.5, -12.5), (40, -2), (42, 12), (80.5, 80.5), (78.5, 87), (70, 92.5), (63, 90.5), (25, 22.5), (17.5, 15.5), (9, 11), (1, 9), (-75.5, 9), (-80.5, 3.5), (-80.5, -6.5), (-75.5, -11), (2.5, -10.5), (13, -14), (24, -22.5), (64, -90.5)]
    curtain(k, bar, gold, plan, 0, 138, 3.6, 7.2, 0.14, 0.14, 0.9, 0.5, roof, 1.6)
    for F, h in sides(plan):
        strip(k, pale, F, -h, h, 0, 14, 0.8)
        strip(k, pale, F, -h, h, 126, 138, 0.35)
        n = max(1, round(h / 3.6))
        openings(k, gold, F, [(mix(-h, h, (i + 0.5) / n), 2 * h / n * 0.62) for i in range(n)], 128, 135.6, 0.45)
    for x, z in ((74, -88), (74, 88), (-78, -1)):
        k.turned(bar, [(8, 138), (8, 143), (9, 143.6), (9, 145), (0, 146.5)], 12, (x, 0, z))
    return k.node("mandalay-bay", 10.0, 0.55, 8)


def sphere():
    # The biggest ball of light in the world: 112 metres high, its skin a screen. Tonight's show is a swirl of colour.
    k = Kit()
    tones = [0x2A1E7A, 0x4B2FC0, 0x8A3BE0, 0xE04FB0, 0xFF7A5A, 0xFFC04A, 0x39C6E8, 0x1E6FE0]
    show = [mat("lv_show%d" % i, t, 0.6, 0, t, 0.85) for i, t in enumerate(tones)]
    dark, pale, pane = mat("lv_spherebase", 0x2B2D33, 0.6, 0.3), stucco("spherepale", 0xD5D2CB), glass(0x4A5A66)
    r, c = 78.6, 33.4
    n, m = 72, 36
    lo = math.acos(-(c - 5) / r)
    at = lambda i, j: (math.sin(lo * i / m) * math.cos(TAU * j / n) * r, c + math.cos(lo * i / m) * r, math.sin(lo * i / m) * math.sin(TAU * j / n) * r)  # noqa: E731
    def swirl(i, j):
        u, v = TAU * j / n, lo * i / m
        near = min(1, i / 5)
        return near * (math.sin(3 * u + 5.5 * v + 1.2 * math.sin(2 * u - 3 * v)) + 0.7 * math.sin(2 * u - 7 * v + 0.8) + 0.4 * math.sin(7 * u + 2 * v))
    banded(k, show, m, n, at, swirl)
    k.turned(dark, [(73.5, 5.2), (76, 4.6), (76, 0)], 64)
    k.turned(pane, [(76.2, 0.4), (76.2, 4)], 64)
    k.turned(pale, [(80, 0), (80, 0.5), (76, 0.5)], 64)
    return k.node("light-sphere", 8.0, 0.85, 6)


def luxor():
    # A pyramid of black glass as high as a thirty-floor building, with a sphinx at its door and an obelisk before that.
    k = Kit()
    black, line, sand, lit = mat("lv_blackglass", 0x33302E, 0.12, 0.65), mat("lv_luxline", 0x5B5650, 0.4, 0.5), stucco("sand", 0xD2AE78), lamp("beam", 0xEAF6FF, 2.0)
    blue, gold, dark = mat("lv_nemes", 0x2F6FA8, 0.6), mat("lv_gold", 0xD9A93C, 0.35, 0.6), mat("lv_dark", 0x2D2C2B, 0.9)
    a, top = 91.5, 107
    P = lambda ax, az, s, y, d=0.0: ((ax * (1 - y / top) + az * s * (1 - y / top)) * a + ax * d, y + d * 0.8, (az * (1 - y / top) + ax * s * (1 - y / top)) * a + az * d)  # noqa: E731
    for ax, az in SIDES:
        k.poly(black, P(ax, az, -1, 0), P(ax, az, 1, 0), P(ax, az, 0, top))
        for i in range(1, 30):
            y = top * i / 30
            k.grid(line, [[P(ax, az, s, y + o, 0.12) for s in (-1, 1)] for o in (-0.25, 0.25)], angle=20)
        for i in range(-7, 8):
            s = i / 8
            k.grid(line, [[P(ax, az, (s * a + o) / a, 0, 0.12), P(ax, az, 0, top * (1 - abs(s)) * 1.0, 0.12) if False else ((ax * abs(s) + az * s) * a + ax * 0.12 + az * o, top * (1 - abs(s)), (az * abs(s) + ax * s) * a + az * 0.12 + ax * o)] for o in (-0.18, 0.18)], angle=20)
    for sx in (-1, 1):
        for sz in (-1, 1):
            k.pipe(line, [(sx * a, 0, sz * a), (0, top, 0)], 0.5, 4)
            for i in range(1, 24):
                q = i / 24
                k.ball(lit, 0.35, (sx * a * (1 - q), top * q + 0.4, sz * a * (1 - q)), (1, 1, 1), 4, 3)
    k.box(lit, (4, 2.2, 4), (0, top - 1.8, 0), None, 0.4)
    # The sphinx, lying with its paws to the Strip ( +x ).
    bx = 118
    k.pipe(sand, [(92, 9, 0), (100, 10.5, 0), (110, 11, 0), (118, 13, 0)], [8.5, 9.5, 9.5, 8], 14)
    for s in (-1, 1):
        k.box(sand, (34, 6.2, 5.0), (bx + 11, 0, s * 8.2))
        k.box(sand, (5, 3, 5.4), (bx + 27.6, 0, s * 8.2))
        k.pipe(sand, [(94, 4, s * 9.5), (99, 8, s * 9.5), (104, 3.4, s * 10.5), (112, 3, s * 10.5)], [5.6, 5.6, 3.4, 2.4], 8)
    k.grid(sand, [[(bx + 1 + x, y, z) for x, z in ((6, -6), (8, 0), (6, 6), (-5, 8), (-8, 0), (-5, -8))] for y in (6, 13, 19)], True, 40)
    k.ball(sand, 5.6, (bx + 3, 25.4, 0), (0.95, 1.25, 0.95), 18, 14)
    k.pipe(sand, [(bx + 8.0, 27, 0), (bx + 9.3, 24.6, 0)], [0.6, 1.0], 6)
    for s in (-1, 1):
        k.ball(mat("lv_white", 0xEFEDE8, 0.6), 0.75, (bx + 7.6, 27, s * 2), (0.5, 0.55, 1.3), 8, 5)
        k.ball(dark, 0.42, (bx + 7.95, 27, s * 2), (0.4, 0.8, 0.9), 6, 4)
        # The headcloth's wings, striped.
        for i in range(8):
            y = 15 + i * 2.1
            w = 5.4 + 4.0 * math.sin(math.pi * min(1, (y - 12) / 22)) ** 0.8
            k.box(blue if i % 2 else gold, (7.4, 2.12, max(0.6, w - 4.6)), (bx - 0.4, y, s * (4.4 + (w - 4.6) / 2)))
    k.pipe(dark, [(bx + 8.1, 22.2, -1.7), (bx + 8.5, 22.0, 0), (bx + 8.1, 22.2, 1.7)], 0.25, 5)
    for i in range(5):
        k.turned(blue if i % 2 else gold, [(6.6 - i * 0.9, 30 + i * 0.75), (6.5 - i * 0.95, 30.75 + i * 0.75), (5.2 - i * 0.9, 30.76 + i * 0.75)], 18, (bx + 1.6, 0, 0))
    k.box(gold, (1.6, 2.6, 1.0), (bx + 7.6, 30, 0), None, 0.5)
    k.turned(sand, [(1.0, 16), (0.8, 19.8)], 8, (bx + 8, 0, 0))
    k.poly(dark, (bx + 9.05, 0, -4), (bx + 9.05, 0, 4), (bx + 9.05, 9, 3), (bx + 9.05, 9, -3))
    # The obelisk.
    ox = 158
    k.box(sand, (8, 3, 8), (ox, 0, 0), None, 0.9)
    k.box(sand, (4.6, 36, 4.6), (ox, 3, 0), None, 0.66)
    pyramid(k, gold, oblong(ox - 1.5, ox + 1.5, -1.5, 1.5), 39, 43)
    for y in range(6, 36, 5):
        for ax, az in SIDES:
            w = 2.31 - y * 0.0215
            k.box(dark, (0.12 if ax else 1.4, 1.8, 0.12 if az else 1.4), (ox + ax * w, y, az * w))
    return k.node("luxor-pyramid", 9.0, 0.55, 8)


def excalibur():
    # A storybook castle between two white slabs of rooms: red, blue and gold caps on two dozen towers.
    k = Kit()
    white, trim, pane, roof = stucco("cast", 0xEDE8DC), stucco("casttrim", 0xD9D0BC), glass(0x55666E), roof_()
    caps = [mat("lv_cap%d" % i, t, 0.5) for i, t in enumerate((0xC23A34, 0x2F63B0, 0xD9A23A, 0x3F8F86))]
    a = [(105.5, -4.5), (97, 85.5), (76.5, 100.5), (-10.5, 91.5), (-17, 79), (-16, 67), (65.5, 77), (76, 72), (85, 60), (90, -6)]
    b = [(26.5, -101.5), (24.5, -84.5), (20, -79.5), (-51, -88), (-60.5, -80), (-70, 9), (-74.5, 11), (-88, 8), (-87, -86), (-67, -104), (-51, -108)]
    for pts in (a, b):
        curtain(k, white, pane, pts, 0, 78, 2.95, 3.5, 0.4, 0.2, 1.4, 0.35, roof, 1.6)
        for F, h in sides(pts):
            strip(k, trim, F, -h, h, 70, 71.6, 0.8)
            for i in range(round(h / 1.8)):
                k.box(white, (1.6, 1.8, 0.8), (mix(-h, h, (i + 0.5) / round(h / 1.8)), 79.4, 0), F)
    for i, (x, z) in enumerate(((105, -4), (92, 92), (-12, 90), (-14, 68), (26, -96), (-50, -98), (-78, -96), (-76, 10))):
        k.turned(white, [(6.5, 0), (6.5, 82), (7.8, 84), (7.8, 88)], 14, (x, 0, z))
        k.turned(caps[i % 3], [(8.0, 88), (4.0, 97), (0.1, 110)], 14, (x, 0, z))
    curtain(k, trim, pane, [(-60, 60), (84, 66), (90, -70), (-60, -78)], 0, 12, 6, 6, 0.4, 0.3, 1.4, 0.5, roof, 1.6)

    def crown(x, z, r, y, n):
        for i in range(n):
            t = TAU * i / n
            k.box(white, (r * 0.32, 1.5, r * 0.32), (x + math.cos(t) * r * 1.12, y, z + math.sin(t) * r * 1.12))
    rounds = [(96, -55, 5, 34), (85, -44, 7, 46), (74, -82, 5, 40), (61, -73, 8, 58), (64, -33, 5, 66), (24, -39, 6.4, 72), (-12, 29, 6, 60), (-47, 57, 6, 44), (-35, 42, 4.6, 52), (44, 10, 5.4, 64), (10, 4, 7.5, 50), (-30, -20, 6, 56)]
    for i, (x, z, r, h) in enumerate(rounds):
        k.turned(white, [(r, 0), (r, h - 3), (r * 1.2, h - 1.4), (r * 1.2, h)], 14, (x, 0, z))
        crown(x, z, r, h, 8)
        k.turned(caps[i % 4], [(r * 1.02, h), (r * 0.5, h + r * 1.6), (0.08, h + r * 3.4)], 14, (x, 0, z))
        k.pipe(caps[2], [(x, h + r * 3.3, z), (x, h + r * 3.3 + 4, z)], 0.12, 4)
        for q in range(3):
            t = TAU * (q / 3 + 0.1 * i)
            openings(k, pane, facing(x + math.cos(t) * r * 0.99, z + math.sin(t) * r * 0.99, math.cos(t), math.sin(t)), [(0, 1.0)], h * 0.62, h * 0.62 + 3, 0.1)
    for i, (x, z, h) in enumerate(((70, -13, 48), (-16, 56, 42), (40, -36, 54), (27, -66, 44), (-59, 2, 40), (70, -57, 52), (-53, 22, 46), (28, 34, 38))):
        t = 0.65
        sq = [(x + (u * math.cos(t) - v * math.sin(t)) * 7, z + (u * math.sin(t) + v * math.cos(t)) * 7) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        plain(k, white, sq, 0, h, roof, 1.4, trim)
        for F, hh in sides(sq):
            openings(k, pane, F, [(-3, 1.6), (3, 1.6)], h - 9, h - 5)
            openings(k, pane, F, [(-3, 1.6), (3, 1.6)], h - 18, h - 14)
        pyramid(k, caps[(i + 1) % 4], scaled(sq, 0.94), h + 1, h + 13)
    # The gate toward the Strip.
    F = facing(92, 20, 1, 0)
    k.box(white, (22, 22, 8), (0, 0, 2), F)
    round_head(k, mat("lv_dark", 0x2D2C2B, 0.9), F, 0, 5, 0, 9, 6.06, 10, trim, 1.2, 6.5)
    for s in (-13, 13):
        x, _, z = F(s, 0, 3)
        k.turned(white, [(4.6, 0), (4.6, 28), (5.6, 29.4), (5.6, 31)], 12, (x, 0, z))
        crown(x, z, 4.6, 31, 8)
        k.turned(caps[0], [(4.8, 31), (2.4, 38), (0.08, 46)], 12, (x, 0, z))
    return k.node("excalibur-castle", 9.0, 0.5, 8)


def bronze_lion():
    # Fourteen metres of gold-brown bronze, all planes, sitting up with its mouth open on a fluted white drum at the busiest crossing.
    k = Kit()
    bronze, dark, white, tile = mat("lv_lion", 0xB98A45, 0.34, 0.6), mat("lv_dark", 0x2D2C2B, 0.9), stucco("liondrum", 0xEDE9E0), mat("lv_liontile", 0x24303A, 0.3, 0.2)
    n = 34
    k.grid(white, [[(math.cos(TAU * i / (2 * n)) * r, y, math.sin(TAU * i / (2 * n)) * r) for i in range(2 * n) for r in ((7.0 if i % 2 else 7.6) + e,)] for y, e in ((0, 0), (6.0, 0.1))], True, 20)
    k.turned(tile, [(7.9, 6.0), (8.0, 7.4), (0, 7.5)], 40)
    y0 = 7.5
    P = lambda x, y, z: (x, y0 + y, z)  # noqa: E731
    for m, r in (([(-3.6, 1.9, 0), (-2.6, 2.6, 0), (-1.2, 4.2, 0), (0.4, 6.2, 0), (1.2, 8.2, 0)], [2.0, 2.7, 2.8, 2.7, 2.2]),):
        k.pipe(bronze, [P(*q) for q in m], r, 10)
    for e in (-1, 1):
        k.pipe(bronze, [P(0.9, 6.4, e * 1.7), P(1.7, 3.8, e * 1.9), P(2.0, 1.9, e * 1.9), P(2.3, 0.5, e * 1.95)], [1.55, 1.2, 0.85, 0.95], 8)
        k.ball(bronze, 2.3, P(-2.2, 2.2, e * 2.0), (1.15, 1.0, 0.62), 9, 6)
        k.pipe(bronze, [P(-2.2, 0.9, e * 2.8), P(0.6, 0.6, e * 3.1)], [0.9, 0.7], 7)
        for x, z in ((3.0, 1.95), (1.2, 3.2)):
            k.ball(bronze, 0.95, P(x, 0.55, e * z), (1.35, 0.62, 1.05), 8, 5)
            for t in range(4):
                k.ball(bronze, 0.34, P(x + 1.05, 0.38, e * z + (t - 1.5) * 0.46), (1.3, 1, 0.8), 5, 4)
    # The mane: broad flat locks laid like shingles from the crown to the chest.
    for cx, cy, r, tall, count, tilt in ((-0.1, 11.6, 1.75, 2.6, 11, 0.5), (0.5, 10.2, 2.15, 3.3, 12, 0.35), (0.8, 8.5, 2.45, 3.6, 12, 0.2), (1.1, 6.6, 2.3, 3.3, 11, 0.05)):
        for i in range(count):
            t = TAU * (i + 0.5 * (count % 2)) / count
            c, s, w = math.cos(t), math.sin(t), math.pi / count * 1.35
            if c > 0.86 and cy > 9:
                continue
            top, mid, low = (r * 0.78, 0.6), (r * 1.12, -tall * 0.42), (r * 0.98, -tall)
            Q = lambda q, d, a: P(cx + math.cos(t + a) * q - tilt * d * 0.12, cy + d, math.sin(t + a) * q * 1.06)  # noqa: E731,B023
            a0, a1, b0, b1, bm, e0 = Q(top[0], top[1], -w), Q(top[0], top[1], w), Q(mid[0], mid[1], -w), Q(mid[0], mid[1], w), Q(mid[0] * 1.13, mid[1], 0), Q(low[0], low[1], w * 0.3)
            k.poly(bronze, a0, bm, b0)
            k.poly(bronze, a0, a1, bm)
            k.poly(bronze, a1, b1, bm)
            k.poly(bronze, b0, bm, e0)
            k.poly(bronze, bm, b1, e0)
            k.poly(bronze, b0, e0, b1)
    # Locks standing out all round its face.
    for i in range(15):
        t, w = TAU * i / 15, TAU / 30 * 1.3
        R = lambda q, x, a: P(x, 10.9 + math.cos(t + a) * q * 1.05, math.sin(t + a) * q)  # noqa: E731,B023
        long = 2.75 + (0.35 if i % 2 else 0) + (0.5 if abs(t - math.pi) < 0.7 else 0)
        a0, a1, b0, b1, bm, e0 = R(1.35, 1.9, -w), R(1.35, 1.9, w), R(2.3, 1.3, -w), R(2.3, 1.3, w), R(2.35, 1.75, 0), R(long, 0.5, w * 0.3)
        for tri in ((a0, bm, b0), (a0, a1, bm), (a1, b1, bm), (b0, bm, e0), (bm, b1, e0), (b0, e0, b1)):
            k.poly(bronze, *tri)
    # Its head.
    k.ball(bronze, 1.75, P(1.7, 11.1, 0), (1.05, 1.08, 0.92), 10, 8)
    k.box(bronze, (1.9, 0.95, 1.5), P(3.3, 10.75, 0), None, 0.78)
    k.box(dark, (1.3, 0.6, 1.1), P(3.0, 10.2, 0))
    k.box(bronze, (1.7, 0.5, 1.15), P(3.05, 9.7, 0), None, 1.1)
    k.box(dark, (0.2, 0.42, 0.7), P(4.12, 11.2, 0), None, 0.7)
    k.pipe(bronze, [P(2.3, 12.6, 0), P(3.9, 11.7, 0)], [0.62, 0.42], 6)
    for e in (-1, 1):
        k.pipe(bronze, [P(2.6, 12.35, e * 0.35), P(2.7, 12.45, e * 1.2)], 0.24, 5)
        k.ball(dark, 0.22, P(3.12, 11.95, e * 0.72), (0.7, 0.8, 1), 6, 4)
        k.ball(bronze, 0.62, P(0.9, 12.4, e * 1.6), (0.5, 1, 0.9), 7, 5)
    k.pipe(bronze, [P(-4.4, 0.6, 0), P(-4.6, 0.4, 2.0), P(-2.6, 0.35, 4.4), P(-1.0, 0.4, 5.0)], [0.4, 0.35, 0.35, 0.6], 6)
    return k.node("bronze-lion", 5.0, 0.5, 12)


def raider_stadium():
    # The stadium that looks like a car: black glass all round, one long line of light, and a clear roof.
    k = Kit()
    black, chrome, clear, lit, seats, grass, line = mat("lv_blackglass", 0x2B2C2F, 0.12, 0.6), mat("lv_chrome", 0xC4C8CB, 0.25, 0.8), mat("lv_etfe", 0xE6EBEE, 0.5), lamp("stad", 0xF4F8FF, 1.3), mat("lv_seats", 0x4A4C50, 0.8), mat("lv_turf", 0x4C7F3A, 1.0), mat("lv_line", 0xF1F1EC, 0.9)
    n = 72
    ring = lambda a, b, p=2.3: oval(a, b, n, (0, 0), p)  # noqa: E731
    lift = lambda pts, y: [(x, y + 6 * (x / 146), z) for x, z in pts]  # noqa: E731
    k.grid(black, [lift(ring(141, 119), -4) if False else [(x, 0, z) for x, z in ring(141, 119)], lift(ring(146, 124), 16), lift(ring(145, 123), 30), lift(ring(138, 116), 41), lift(ring(124, 103), 49)], True, 40)
    for a, b, y, m, w in ((146.4, 124.4, 17, lit, 0.8), (145.6, 123.6, 29, chrome, 0.5), (138.6, 116.6, 40.6, lit, 0.5), (141.6, 119.6, 1.2, chrome, 0.5)):
        pts = lift(ring(a, b), y)
        k.pipe(m, pts + pts[:1], w * 0.6, 5, caps=False)
    k.grid(chrome, [lift(ring(124, 103), 49), lift(ring(121, 100), 50.5), lift(ring(112, 92), 50.5)], True, 40)
    k.grid(clear, [lift(ring(112, 92), 50.5), lift(ring(84, 68), 57), lift(ring(48, 38), 61), lift(ring(10, 8), 62.6)], True, 60, True)
    for i in range(0, n, 3):
        o, p, q = lift(ring(112, 92), 50.8)[i], lift(ring(84, 68), 57.4)[i], lift(ring(10, 8), 63)[i]
        k.pipe(chrome, [o, p, tuple(mix(u, v, 0.5) + (1.2 if j == 1 else 0) for j, (u, v) in enumerate(zip(p, q))), q], 0.4, 4, caps=False)
    # The great doors that open to the Strip.
    F = facing(140, 0, 1, 0)
    for i in range(9):
        k.box(chrome, (0.6, 27, 1.6), ((i - 4) * 8, 2, 5.4), F)
    k.box(glass(0x5A7080), (66, 26, 1), (0, 2, 5.2), F)
    k.box(lit, (68, 0.7, 2), (0, 28.6, 5.4), F)
    return k.node("black-stadium", 10.0, 0.6, 8)


def high_roller():
    # The wheel behind the Strip: 167 metres, twenty-eight glass balls on a rim held by cables.
    k = Kit()
    white, pane, lit, cab = mat("lv_white", 0xEFEDE8, 0.5, 0.1), glass(0x6C8EA0), lamp("wheel", 0xFF5AC8, 1.4), mat("lv_wheelcab", 0xD9DDE0, 0.35, 0.4)
    c, r, n = 86.5, 75.5, 28
    # ( Its plane is north and south: x here. )
    k.pipe(white, [(math.cos(TAU * i / 112) * r, c + math.sin(TAU * i / 112) * r, 0) for i in range(113)], 1.15, 8, caps=False)
    for z in (-1.3, 1.3):
        k.pipe(lit, [(math.cos(TAU * i / 112) * (r - 0.4), c + math.sin(TAU * i / 112) * (r - 0.4), z) for i in range(113)], 0.24, 4, caps=False)
    for i in range(n):
        t = TAU * i / n
        for z in (-5.5, 5.5):
            k.pipe(white, [(0, c, z), (math.cos(t) * r, c + math.sin(t) * r, 0)], 0.1, 3, caps=False)
        x, y = math.cos(t + 0.11) * (r + 4.3), c + math.sin(t + 0.11) * (r + 4.3)
        k.ball(pane, 3.3, (x, y, 0), (1, 1, 1), 12, 8)
        k.box(cab, (3.4, 0.5, 5.4), (x, y - 2.3, 0))
        for z in (-2.2, 2.2):
            ring = [(x + math.cos(TAU * j / 14) * 3.1, y + math.sin(TAU * j / 14) * 3.1, z * 0.45) for j in range(15)]
            k.pipe(cab, ring, 0.2, 4, caps=False)
    k.pipe(white, [(0, c, -8.5), (0, c, 8.5)], 3.4, 18)
    k.pipe(lit, [(0, c, -8.7), (0, c, 8.7)], 2.2, 18)
    for s in (-1, 1):
        for z in (-1, 1):
            k.pipe(white, [(s * 27, 0, z * 13), (s * 1.0, c - 1, z * 6.6)], [2.0, 1.5], 10)
    k.pipe(white, [(0, 0, 34), (0, c, 8)], [1.9, 1.4], 10)
    curtain(k, cab, pane, oblong(-23, 23, -12, 12), 0, 9, 4.5, 4, 0.16, 0.2, 0.3, 0.4, roof_(), 0.8)
    return k.node("strip-wheel", 9.0, 0.6, 8)


def welcome_sign():
    # The sign of 1959, whose maker gave it to everybody: a stretched diamond, seven silver dollars, a star that turns.
    k = Kit()
    white, blue, red, yellow, gold, dark = lamp("signwhite", 0xFFF9E8, 0.55), mat("lv_signblue", 0x2C5FB5, 0.5), lamp("signred", 0xE8362A, 0.9), lamp("signyellow", 0xFFC73A, 1.3), mat("lv_signrim", 0xE7B63C, 0.4, 0.3), mat("lv_dark", 0x2D2C2B, 0.9)
    bulb, silver = lamp("bulbs", 0xFFE7A8, 2.0), lamp("coin", 0xF4F6F8, 0.4)
    for z in (-1.55, 1.55):
        k.box(blue, (0.34, 7.9, 0.34), (0, 0, z))
    # ( It reads from both sides: the front is +x. )
    shape = [(-3.8, 4.95), (-2.6, 6.05), (0, 6.75), (2.6, 6.05), (3.8, 4.95), (3.8, 4.15), (2.6, 2.95), (0, 2.1), (-2.6, 2.95), (-3.8, 4.15)]
    fine = []
    for (a, b), (c, d) in zip(shape, shape[1:] + shape[:1]):
        fine += [(mix(a, c, q), mix(b, d, q)) for q in (0, 0.25, 0.5, 0.75)]
    for way in (1, -1):
        F = facing(way * 0.2, 0, way, 0)
        k.poly(white, *[F(s, y, 0.05) for s, y in fine])
        k.grid(gold, [[F(s * q, 4.4 + (y - 4.4) * q, d) for s, y in fine] for q, d in ((1.0, 0.05), (1.0, 0.16), (1.07, 0.16), (1.07, -0.2))], True, 30)
        for i, (s, y) in enumerate(fine):
            k.ball(bulb, 0.07, F(s * 1.035, 4.4 + (y - 4.4) * 1.035, 0.2), (1, 1, 1), 5, 3)
        # Its seven coins, a red letter on each.
        for i, ch in enumerate("WELCOME"):
            s = -(i - 3) * 0.78
            y = 6.62 - 0.045 * (i - 3) ** 2 + 0.42
            k.poly(silver, *[F(s + math.cos(TAU * j / 18) * 0.41, y + math.sin(TAU * j / 18) * 0.41, 0.2) for j in range(18)])
            k.pipe(gold, [F(s + math.cos(TAU * j / 18) * 0.42, y + math.sin(TAU * j / 18) * 0.42, 0.2) for j in range(19)], 0.035, 4)
            board(k, red, F, ch, s, y, 0.46, 0.23, 0.085)
        board(k, dark, F, "TO FABULOUS", 0, 5.42, 0.34, 0.08, 0.06, thin=0.78)
        board(k, red, F, "LAS VEGAS", 0, 4.46, 1.0, 0.09, 0.17, step=0.78, thin=0.56)
        board(k, dark, F, "NEVADA", 0, 3.42, 0.42, 0.08, 0.075, thin=0.8)
        if way > 0:
            # The star.
            star = [F(math.cos(math.pi * i / 8 + math.pi / 2) * (1.0 if i % 2 == 0 else 0.34), 8.55 + math.sin(math.pi * i / 8 + math.pi / 2) * (1.0 if i % 2 == 0 else 0.34), 0.0) for i in range(16)]
            c = F(0, 8.55, 0.22)
            c2 = F(0, 8.55, -0.5)
            for i in range(16):
                k.poly(yellow, star[i], star[(i + 1) % 16], c)
                k.poly(yellow, star[i], star[(i + 1) % 16], c2)
    k.box(mat("lv_kerb", 0xCFC8BA, 0.95), (3.4, 0.22, 7), (0, 0, 0))
    for z in (-2.6, -1.0, 1.0, 2.6):
        k.ball(mat("lv_bush", 0x5F8A4A, 1.0), 0.45, (0.8, 0.45, z), (1, 0.8, 1), 7, 5)
    return k.node("welcome-sign", 3.0, 0.7, 12)


def light_canopy():
    # Fremont Street's roof: a barrel vault of forty-nine million lights over four blocks, twenty-seven metres up.
    k = Kit()
    white, frame = mat("lv_canopy", 0xE6E6E2, 0.5, 0.2), mat("lv_canopyframe", 0xB9BCC0, 0.4, 0.5)
    tones = [0x2B1F8A, 0x5A35D0, 0xB23BE0, 0xF04FA8, 0xFF8A4A, 0xFFD24A, 0x3FD0E8, 0x2470E8]
    show = [mat("lv_vault%d" % i, t, 0.6, 0, t, 0.8) for i, t in enumerate(tones)]
    half, r, y0, a0 = 228, 13.6, 14.2, 0.16
    n, m = 114, 12
    at = lambda i, j, q=1.0: (mix(-half, half, i / n), y0 + math.sin(mix(a0, math.pi - a0, j / m)) * (r - 0.6) * q, math.cos(mix(a0, math.pi - a0, j / m)) * r * q)  # noqa: E731
    def show_(i, j):
        x, t = i / n * 34, j / m * math.pi
        return math.sin(x + 2.2 * math.sin(t * 2)) + 0.8 * math.sin(x * 0.43 - t * 3) + 0.35 * math.sin(x * 2.1 + t * 5)
    banded(k, show, n, m, at, show_)
    # Its outside, and its ribs: a white space frame.
    k.grid(white, [[at(i, j, 1.05) for j in range(m + 1)] for i in range(0, n + 1, 6)], angle=40)
    for i in range(0, n + 1, 6):
        k.pipe(frame, [at(i, j, 1.075) for j in range(m + 1)], 0.24, 4, caps=False)
    for j in (0, 4, 7, 10, m):
        k.pipe(frame, [at(i, j, 1.075) for i in range(0, n + 1, 6)], 0.22, 4, caps=False)
    for s in (-1, 1):
        k.box(white, (2 * half, 1.5, 1.2), (0, 14.6, s * 13.9))
        for i in range(17):
            x = mix(-half + 3, half - 3, i / 16)
            k.pipe(white, [(x, 0, s * 14.0), (x, 15, s * 14.0)], 0.55, 8, caps=False)
            for e in (-1, 1):
                if -half < x + e * 8 < half:
                    k.pipe(white, [(x, 9.6, s * 14.0), (x + e * 6, 14.8, s * 14.0)], 0.3, 5, caps=False)
    return k.node("light-canopy", 6.0, 0.85, 5)


def neon_cowboy():
    # The cowboy of downtown, twelve metres high in painted steel and neon, one thumb out.
    k = Kit()
    skin, yellow, blue, red, brown, dark = mat("lv_cskin", 0xE0A878, 0.6), mat("lv_cyel", 0xE8C23C, 0.5), mat("lv_cblue", 0x2E5AA0, 0.6), mat("lv_cred", 0xC2362C, 0.5), mat("lv_cbrown", 0x7A4E2C, 0.6), mat("lv_dark", 0x2D2C2B, 0.9)
    tube, pink, aqua = lamp("cowyellow", 0xFFD85A, 1.6), lamp("cowpink", 0xFF5A8A, 1.6), lamp("cowaqua", 0x62D8FF, 1.6)
    F = facing(0, 0, 1, 0)

    def slab(m, neon, pts, d=0.35):
        k.poly(m, *[F(s, y, d) for s, y in pts])
        k.poly(m, *[F(s, y, 0) for s, y in pts])
        ring = pts + pts[:1]
        k.grid(m, [[F(s, y, 0) for s, y in ring], [F(s, y, d) for s, y in ring]], angle=20)
        if neon:
            k.pipe(neon, [F(s, y, d + 0.08) for s, y in ring], 0.055, 4, caps=False)
    slab(blue, aqua, [(-1.5, 1.4), (-0.6, 1.4), (-0.15, 5.0), (0.15, 5.0), (0.6, 1.4), (1.5, 1.4), (1.45, 5.9), (-1.45, 5.9)])
    for s in (-1, 1):
        slab(brown, tube, [(s * 1.6, 0), (s * 0.3, 0), (s * 0.45, 1.6), (s * 1.6, 1.6)])
    slab(yellow, pink, [(-1.55, 5.9), (1.55, 5.9), (2.0, 8.6), (0.8, 9.2), (-0.8, 9.2), (-2.0, 8.6)], 0.5)
    slab(brown, None, [(-1.5, 5.6), (1.5, 5.6), (1.5, 6.1), (-1.5, 6.1)], 0.6)
    slab(red, pink, [(-0.9, 9.2), (0.9, 9.2), (0, 8.2)], 0.65)
    slab(skin, None, [(-0.75, 9.2), (0.75, 9.2), (0.95, 10.4), (0.7, 11.1), (-0.7, 11.1), (-0.95, 10.4)], 0.55)
    slab(yellow, tube, [(-2.2, 11.0), (2.2, 11.0), (1.1, 11.35), (0.95, 12.6), (0, 12.3), (-0.95, 12.6), (-1.1, 11.35)], 0.7)
    for s in (-0.35, 0.35):
        k.ball(dark, 0.12, F(s, 10.55, 0.58), (1, 1, 1), 6, 4)
    k.pipe(dark, [F(-0.35, 9.9, 0.6), F(0, 9.75, 0.6), F(0.4, 9.95, 0.6)], 0.05, 4)
    k.pipe(tube, [F(0.4, 9.95, 0.66), F(1.1, 9.8, 0.66)], 0.06, 4)
    slab(yellow, pink, [(-1.9, 8.5), (-2.9, 6.6), (-1.7, 5.7), (-1.5, 6.3), (-2.1, 6.8), (-1.5, 7.6)], 0.45)
    slab(yellow, pink, [(1.9, 8.5), (3.4, 7.6), (4.6, 9.0), (4.1, 9.4), (3.2, 8.6), (1.7, 7.5)], 0.45)
    slab(skin, None, [(4.1, 9.4), (4.6, 9.0), (5.1, 9.5), (4.9, 10.4), (4.65, 10.4), (4.6, 9.8), (4.2, 9.9)], 0.5)
    k.box(dark, (5.6, 1.0, 1.2), (0, -0.2, -0.2), F)
    for s in (-1.2, 1.2):
        k.pipe(dark, [F(s, 0, -0.3), F(s, 9, -0.3)], 0.12, 5)
    return k.node("neon-cowboy", 3.0, 0.7, 12)


def adventuredome():
    # Five acres of rides under pink glass.
    k = Kit()
    pink, bar, pale, lit = mat("lv_pinkglass", 0xC8527C, 0.15, 0.5), mat("lv_domebar", 0xF0E4E6, 0.5), stucco("domepale", 0xE6D6C8), lamp("domepink", 0xFF6FB0, 1.0)
    plan = [(-65, -69.5), (-40.5, -77.5), (-18, -79), (2.5, -76.5), (30, -66), (52.5, -50.5), (65.5, -35.5), (28.5, -6), (39.5, 13.5), (21, 22.5), (18, 55), (2, 72.5), (-19.5, 79.5), (-45, 73), (-63, 53), (-65, 24.5)]
    plain(k, pale, plan, 0, 12, roof_(), 1.6, bar)
    r, at = 40, (-22, 30)
    prof = [(r, 12), (r * 1.02, 20), (r * 0.93, 29), (r * 0.74, 37), (r * 0.46, 42.5), (r * 0.16, 45), (0.1, 45.3)]
    k.turned(pink, prof, 32, (at[0], 0, at[1]), angle=20)
    for i in range(32):
        t = TAU * i / 32
        k.pipe(bar, [(at[0] + math.cos(t) * q * 1.006, y, at[1] + math.sin(t) * q * 1.006) for q, y in prof[:-1]], 0.26, 4, caps=False)
    for q, y in prof[:-1]:
        k.pipe(bar, [(at[0] + math.cos(TAU * i / 32) * q * 1.006, y, at[1] + math.sin(TAU * i / 32) * q * 1.006) for i in range(33)], 0.26, 4, caps=False)
    k.pipe(lit, [(at[0] + math.cos(TAU * i / 32) * (r + 0.6), 13.8, at[1] + math.sin(TAU * i / 32) * (r + 0.6)) for i in range(33)], 0.3, 4, caps=False)
    return k.node("pink-dome", 8.0, 0.6, 8)


BUILD = {"strat-tower": strat_tower, "vegas-eiffel": vegas_eiffel, "paris-balloon": paris_balloon, "paris-hotel": paris_hotel, "bellagio-hotel": bellagio, "bellagio-fountains": bellagio_fountains, "new-york-hotel": ny_ny,
         "campanile": campanile, "caesars-augustus": caesars_augustus, "caesars-tower": caesars_palace_tower, "caesars-octavius": caesars_octavius, "wynn-tower": wynn_tower, "encore-tower": encore_tower, "mandalay-bay": mandalay_bay,
         "light-sphere": sphere, "luxor-pyramid": luxor, "excalibur-castle": excalibur, "bronze-lion": bronze_lion, "black-stadium": raider_stadium, "strip-wheel": high_roller, "welcome-sign": welcome_sign, "light-canopy": light_canopy,
         "neon-cowboy": neon_cowboy, "pink-dome": adventuredome}

if __name__ == "__main__":
    main(BUILD)

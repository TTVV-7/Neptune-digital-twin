"""Toronto's best-known buildings for City Drive, one file each (src/drive-app/city/icon-places.js says where
they stand and which mapped buildings each takes the place of; the CN Tower is drawn in icons.js).

    FILE=toronto bl/bin/python scripts/blender/toronto.py OUT_DIR [id ...]
    node scripts/pack-ride-art.mjs --light --to drive/public/cities/kit/icons OUT_DIR/*.glb

Worked from their outlines on the open map (metres, y up, +x along the heading icon-places.js gives, +z to the
right of that), their known heights, and photographs, looked at and measured.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
from americas import TAU, Kit, SIDES, block, cupola, disc, facing, flagpole, front, glass, hipped, ledge, make, mass, mat, middle, mix, oblong, rail, scaled, statue, tone, wall, words  # noqa: E402
from india import battlements  # noqa: E402

RED, WHITE_F = 0xC8262C, 0xF4F2EC


def maple(k, at, h=9):
    """Canada's flag."""
    x, y, z = at
    flagpole(k, at, h, (RED, WHITE_F, WHITE_F, RED), True, 4.4, 2.2)
    k.ball(tone("maple", RED), 0.5, (x + 2.2, y + h - 1.3, z), (1, 1.2, 0.12), 6, 4)


def gabled(k, wall_, roof, box, y0, y1, along="z", over=0.4):
    """A pitched roof with its two gable walls."""
    x0, x1, z0, z1 = box
    if along == "z":
        c = (x0 + x1) / 2
        for a in (x0 - over, x1 + over):
            k.poly(roof, (a, y0, z0 - over), (a, y0, z1 + over), (c, y1, z1 + over), (c, y1, z0 - over))
        for z in (z0, z1):
            k.poly(wall_, (x0, y0, z), (x1, y0, z), (c, y1 - 0.2, z))
    else:
        c = (z0 + z1) / 2
        for a in (z0 - over, z1 + over):
            k.poly(roof, (x0 - over, y0, a), (x1 + over, y0, a), (x1 + over, y1, c), (x0 - over, y1, c))
        for x in (x0, x1):
            k.poly(wall_, (x, y0, z0), (x, y0, z1), (x, y1 - 0.2, c))


def toronto_stadium():
    # The stadium beside the tower, 1989: a concrete drum with a hotel in its north side, under a white roof of four panels that roll back.
    k = Kit()
    concrete, pale, pane, roof, seam = tone("ro_conc", 0xBDB6A9), tone("ro_pale", 0xD5D0C5), glass(0x35474F), tone("ro_roof", 0xF1F2F0, 0.6), tone("ro_seam", 0xC9CCCB, 0.6)
    N = 56
    def ring(r, y, sq=0.0):
        out = []
        for i in range(N):
            t = TAU * i / N
            c, s = math.cos(t), math.sin(t)
            q = r * (1 + sq * (1 / max(abs(c), abs(s)) - 1))
            out.append((c * q, y, s * q))
        return out
    k.grid(concrete, [ring(103, 0, 0.22), ring(103, 12, 0.22), ring(105, 12.2, 0.22), ring(105, 14.6, 0.22), ring(101, 15, 0.2)], True, 25)
    k.grid(pane, [ring(99, 15, 0.16), ring(99, 27, 0.16)], True, 25)
    k.grid(concrete, [ring(103, 27, 0.16), ring(104, 28, 0.16), ring(104, 38, 0.16), ring(98, 38.6, 0.1), ring(98, 46, 0.0), ring(103, 47, 0), ring(103, 49, 0), ring(90, 49.5, 0)], True, 25)
    for i in range(N):
        t = TAU * (i + 0.5) / N
        c, s = math.cos(t), math.sin(t)
        q = 1 + 0.18 * (1 / max(abs(c), abs(s)) - 1)
        F = facing(c * 101 * q, s * 101 * q, c, s)
        k.box(pale, (2.2, 38, 3.4), (0, 0, 0.4), F)
        if i % 2:
            k.box(pane, (6.0, 6.5, 0.4), (5.6, 3.0, 2.2), F)
    # The roof: a dome a touch flat on top, each panel standing over the last.
    def shell(r, y0, high, t0, t1, n, m=None, x0=None, x1=None):
        rows = []
        for j in range(13):
            a = math.pi / 2 * j / 12
            rows.append([(math.cos(mix(t0, t1, i / n)) * r * math.cos(a) ** 0.92, y0 + high * math.sin(a) ** 0.96, math.sin(mix(t0, t1, i / n)) * r * math.cos(a) ** 0.92) for i in range(n + 1)])
        k.grid(m or roof, rows, angle=60)
        return rows
    shell(101, 49, 34, 0, TAU, 72)
    for w0, w1, lift in ((-34, 6, 1.6), (6, 44, 3.2)):
        # A band of the dome from side to side, raised: x between w0 and w1.
        rows = []
        for i in range(9):
            x = mix(w0, w1, i / 8)
            r = math.sqrt(101 ** 2 - x * x)
            row = []
            for j in range(41):
                a = math.pi * j / 40
                z = math.cos(a) * r
                q = min(1.0, math.hypot(x, z) / 101)
                row.append((x, 49 + lift + 34 * max(0.0, 1 - q ** 2.1) ** 0.52, z * 1.005))
            rows.append(row)
        k.grid(roof, rows, angle=60)
        for row in (rows[0], rows[-1]):
            k.grid(seam, [row, [(x, y - lift - 0.6, z) for x, y, z in row]], angle=60)
            k.pipe(seam, row, 0.35, 4, caps=False)
    for i in range(24):
        t = TAU * i / 24
        k.pipe(seam, [(math.cos(t) * 101.2 * math.cos(a) ** 0.92, 49.15 + 34 * math.sin(a) ** 0.96, math.sin(t) * 101.2 * math.cos(a) ** 0.92) for a in (0, 0.2, 0.45, 0.7)], 0.16, 3, caps=False)
    # The hotel in its north side, and the signs.
    F = facing(-104, 0, -1, 0)
    k.box(pale, (120, 30, 6), (0, 14, 0), F)
    k.panels(pale, lambda u, v, d: F(mix(-58, 58, u), mix(16, 42, v), 3.1 + d), 26, 7, (0.14, 0.18), 0.5, pane)
    blue = tone("ro_blue", 0x1D4F91, 0.6)
    for ax, az, h in ((1, 0, 40.4), (0, -1, 40.4)):
        G = facing(ax * 104, az * 104, ax, az)
        k.box(blue, (38, 5, 0.5), (0, h - 1, 0.6), G)
        words(k, mat("am_ro_lit", 0xFFFFFF, 0.4, 0, 0xFFFFFF, 0.6), G, "TORONTO", 0, h, 2.6, 1.0, 0.2)
    return k.node("toronto-stadium", 16.0, 0.5, 8)


def toronto_city_hall():
    # Viljo Revell's City Hall, 1965: two curved towers cupped round a white saucer, and before them the square, its pool under three arches, and the big letters.
    k = Kit()
    rib, slab, pane, white = tone("ch_rib", 0xCFCBC1), tone("ch_slab", 0xDEDBD2), glass(0x435A64), tone("ch_white", 0xECEAE3)
    def tower(cx, cz, r, t0, t1, top, thick):
        n = 36
        at = lambda i: mix(t0, t1, i / n)  # noqa: E731
        depth = lambda i: 3.0 + (thick - 3.0) * math.sin(math.pi * i / n) ** 0.7  # noqa: E731
        outer = [(cx + math.cos(at(i)) * r, cz + math.sin(at(i)) * r) for i in range(n + 1)]
        inner = [(cx + math.cos(at(i)) * (r - depth(i)), cz + math.sin(at(i)) * (r - depth(i))) for i in range(n + 1)]
        # The back: blank concrete in upright ribs.
        k.grid(rib, [[(x, y, z) for x, z in outer] for y in (8, top)], angle=60)
        for i in range(n * 3 + 1):
            t = mix(t0, t1, i / (n * 3))
            F = facing(cx + math.cos(t) * r, cz + math.sin(t) * r, math.cos(t), math.sin(t))
            k.box(slab, (0.3, top - 8, 0.34), (0, 8, 0.1), F)
        floors = round((top - 11) / 3.42)
        k.grid(pane, [[(x, y, z) for x, z in inner] for y in (8, top)], angle=60)
        for f in range(floors + 1):
            y = 11 + f * (top - 11) / floors
            lip = [(cx + (x - cx) * 0.978, cz + (z - cz) * 0.978) for x, z in inner]
            k.grid(slab, [[(x, y - 0.95, z) for x, z in lip], [(x, y, z) for x, z in lip], [(x, y, z) for x, z in inner]], angle=40)
        for i in range(0, n + 1, 2):
            t = at(i)
            F = facing(inner[i][0], inner[i][1], -math.cos(t), -math.sin(t))
            k.box(slab, (0.3, top - 8, 0.5), (0, 8, 0.1), F)
        for i in (0, n):
            a, b = outer[i], inner[i]
            k.poly(rib, (a[0], 8, a[1]), (b[0], 8, b[1]), (b[0], top, b[1]), (a[0], top, a[1]))
        k.grid(slab, [[(x, top + 0.02, z) for x, z in outer], [(x, top + 0.02, z) for x, z in inner]], angle=30)
        k.grid(rib, [[(x, y, z) for x, z in row] for row, y in ((outer, top), (outer, top + 2.4), (scaled(outer, 0.985, (cx, cz)), top + 2.4), (scaled(outer, 0.985, (cx, cz)), top))], angle=30)
    tower(-11, -2, 40.5, math.radians(181), math.radians(322), 99.5, 12.5)
    tower(-13, 1, 40.5, math.radians(47), math.radians(163), 79.4, 12.0)
    # The podium and the council chamber on its stalk.
    plan = [(24, -57), (66, -55), (52, -44), (44, -31), (42, 17), (33, 57), (-65, 57), (-66, -57)]
    block(k, slab, None, plan, 0, 8, lip=0.9, roof=white)
    c = (4, 0)
    for i in range(len(plan)):
        a, b = plan[i], plan[(i + 1) % len(plan)]
        F, h = wall(a, b, c)
        k.poly(pane, F(-h + 0.6, 0.5, 0.06), F(h - 0.6, 0.5, 0.06), F(h - 0.6, 5.6, 0.06), F(-h + 0.6, 5.6, 0.06))
        for j in range(max(2, round(2 * h / 4.5)) + 1):
            k.box(slab, (0.7, 6.6, 1.2), (mix(-h, h, j / max(2, round(2 * h / 4.5))), 0, 0.5), F)
    s = (-8, 0, 0)
    k.turned(slab, [(6.5, 8), (6, 11), (9, 13), (17.5, 16.6), (23.2, 18.4), (23.4, 19.0)], 56, s, angle=50)
    k.turned(pane, [(22.4, 19.0), (22.4, 20.6)], 56, s)
    k.turned(white, [(23.6, 20.6), (23.6, 21.2), (20, 22.8), (12, 24.6), (0.1, 25.4)], 56, s, angle=50)
    for i in range(28):
        t = TAU * i / 28
        k.pipe(slab, [(s[0] + math.cos(t) * 22.8, 19, math.sin(t) * 22.8), (s[0] + math.cos(t) * 22.8, 20.7, math.sin(t) * 22.8)], 0.16, 4, caps=False)
    # The square: the pool, its arches, the sign.
    water = mat("am_pool2", 0x4F8FA0, 0.1, 0.2)
    x0, x1, z0, z1 = 100, 132, -44, 22
    k.box(slab, (x1 - x0 + 2, 0.5, z1 - z0 + 2), ((x0 + x1) / 2, 0, (z0 + z1) / 2))
    k.box(water, (x1 - x0, 0.1, z1 - z0), ((x0 + x1) / 2, 0.47, (z0 + z1) / 2))
    for z in (-30, -11, 8):
        n = 16
        rows = []
        for i in range(n + 1):
            a = math.pi * i / n
            x, y = (x0 + x1) / 2 - math.cos(a) * 21, 11.5 * math.sin(a) ** 0.8
            w = mix(2.6, 0.9, math.sin(a))
            rows.append([(x, y + 0.35, z - w / 2), (x, y + 0.35, z + w / 2), (x, y - 0.35, z + w / 2), (x, y - 0.35, z - w / 2)])
        k.grid(white, rows, True, 40)
    F = facing(96, -11, 1, 0)
    tones = [0xE0353B, 0xF08A2B, 0xF2C62F, 0x46A85A, 0x2E8FD0, 0x5358B8, 0xB1439A]
    from miami import GLYPHS
    for i, ch in enumerate("TORONTO"):
        m = mat("am_to%d" % i, tones[i], 0.45, 0, tones[i], 0.5)
        for line in GLYPHS[ch]:
            k.pipe(m, [F(-((i - 3) * 3.4 + (u - 0.5) * 2.3), 0.9 + v * 2.7, 0) for u, v in line], 0.36, 6)
    k.box(white, (25, 0.5, 1.6), (0, 0, 0), F)
    maple(k, (80, 0, 30), 14)
    return k.node("toronto-city-hall", 9.0, 0.5, 10)


def romanesque(k, stone, trim, pane, box, rows, bay=4.4, crown=0.0):
    return mass(k, stone, trim, pane, box, rows, bay, 0.5, 0.55, None, crown)


def old_city_hall():
    # E. J. Lennox's City Hall, 1899: brown sandstone round a court, steep green roofs, and off centre the clock tower, 104 m, that stops Bay Street.
    k = Kit()
    stone, trim, pane = tone("oc_stone", 0xA98A68), tone("oc_trim", 0x8A5A45), glass(0x2F3A3F)
    copper, dark, dial = tone("oc_copper", 0x7FA592, 0.75), tone("shade", 0x3B2C22), mat("am_dial", 0xF4EFDC, 0.5, 0, 0xF4EFDC, 0.3)
    rows = [(0, 6, "arch"), (6, 12, "sq"), (12, 18, "arch")]
    for b in ((26, 44, -42, 42), (-44, -28, -42, 42), (-28, 26, -42, -26), (-28, 26, 26, 42)):
        romanesque(k, stone, trim, pane, b, rows)
        x0, x1, z0, z1 = b
        ledge_y = 18
        for i, (ax, az) in enumerate(SIDES):
            F = facing((x0 + x1) / 2 + ax * (x1 - x0) / 2, (z0 + z1) / 2 + az * (z1 - z0) / 2, ax, az)
            h = (z1 - z0) / 2 if ax else (x1 - x0) / 2
            ledge(k, trim, F, -h, h, ledge_y, 0.8, 0.8)
        hipped(k, copper, (x0 - 0.5, x1 + 0.5, z0 - 0.5, z1 + 0.5), 18.8, 28.5)
    # Corner pavilions, each under its own pyramid.
    for x, z in ((36, 36), (36, -36), (-37, 36), (-37, -36)):
        romanesque(k, stone, trim, pane, (x - 9, x + 9, z - 9, z + 9), rows + [(18, 23.5, "arch")], 4.5)
        hipped(k, copper, (x - 9.6, x + 9.6, z - 9.6, z + 9.6), 23.5, 36, 9.0)
        for ax, az in SIDES:
            F = facing(x + ax * 9.2, z + az * 9.2, ax, az)
            k.poly(stone, F(-3.4, 23.4), F(3.4, 23.4), F(0, 29.6))
            k.poly(pane, *disc(F, 1.0, 0.1, 0, 25.4, 12))
    # The middle of the front: three deep arches under a gable.
    F = facing(45.5, -6, 1, 0)
    k.box(stone, (22, 19, 4), (0, 0, -2), F)
    for s in (-6.6, 0, 6.6):
        k.poly(dark, *[F(s + a, b, 0.06) for a, b in [(-2.4, 0), (2.4, 0), (2.4, 4.2)] + [(2.4 * math.cos(math.pi * j / 10), 4.2 + 2.4 * math.sin(math.pi * j / 10)) for j in range(1, 10)] + [(-2.4, 4.2)]])
        k.grid(trim, [[F(s + math.cos(math.pi * j / 10) * r, 4.2 + math.sin(math.pi * j / 10) * r, d) for j in range(11)] for r, d in ((2.4, 0), (2.4, 0.5), (3.1, 0.5), (3.1, 0))], angle=30)
        for a in (-0.7, 0.7):
            k.box(pane, (1.0, 5.4, 0.1), (s + a, 9.2, 0.05), F)
    k.poly(stone, F(-11, 19, 0), F(11, 19, 0), F(0, 29, 0))
    k.pipe(trim, [F(-11.4, 18.8, 0.1), F(0, 29.4, 0.1), F(11.4, 18.8, 0.1)], 0.5, 4)
    k.add(copper, [F(-11, 19, 0), F(0, 29, 0), F(11, 19, 0), F(-11, 19, -14), F(0, 29, -14), F(11, 19, -14)], [(0, 1, 4, 3), (1, 2, 5, 4)], 10)
    for i in range(9):
        k.box(trim, (20 - i * 0.3, 0.2 * (9 - i), 0.42), (0, 0, 0.3 + i * 0.42), F)
    # The clock tower.
    x, z = 40, 10.5
    y = 0
    for y0, y1, r in ((0, 44, 5.2), (44, 60, 5.1), (60, 74, 4.9)):
        for ax, az in SIDES:
            G = facing(x + ax * r, z + az * r, ax, az)
            if y0 == 0:
                k.poly(stone, G(-r, 0), G(r, 0), G(r, y1), G(-r, y1))
                for j in range(4):
                    for s in (-1.4, 1.4):
                        k.box(pane, (0.8, 4.6, 0.1), (s, 20 + j * 5.8, 0.03), G)
            elif y0 == 44:
                k.poly(stone, G(-r, y0), G(r, y0), G(r, y1), G(-r, y1))
                k.poly(dial, *disc(G, 3.2, 0.2, 0, 66.4 - 14, 28))
                k.grid(trim, [disc(G, q, 0.35, 0, 52.4, 28) for q in (3.5, 3.05)], True)
                k.pipe(dark, [G(0, 52.4, 0.4), G(-1.3, 54, 0.4)], 0.16, 4)
                k.pipe(dark, [G(0, 52.4, 0.45), G(0.6, 49.9, 0.45)], 0.11, 4)
            else:
                k.arch(stone, G, -r, r, y0, y1, 0, 2.7, 68.5, 61.5, 1.2, 8, (0.5, 0.3), dark)
                k.box(stone, (0.7, 9, 0.7), (0, 61.5, -0.5), G)
            for e in (-1, 1):
                k.box(stone, (1.5, y1 - y0, 0.6), (e * (r - 0.6), y0, 0.1), G)
            ledge(k, trim, G, -r - 0.4, r + 0.4, y1 - 0.6, 1.0, 0.7)
        y = y1
    for sx in (-1, 1):
        for sz in (-1, 1):
            k.turned(stone, [(1.1, 72), (1.1, 79)], 8, (x + sx * 4.8, 0, z + sz * 4.8))
            k.turned(copper, [(1.3, 79), (0.05, 83.6)], 8, (x + sx * 4.8, 0, z + sz * 4.8))
    k.grid(copper, [[(x + a * w, y_, z + b * w) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for w, y_ in ((5.4, 74.4), (3.4, 82), (1.4, 94), (0.06, 101))], True, 20)
    k.pipe(trim, [(x, 100, z), (x, 103.6, z)], 0.1, 4)
    return k.node("old-city-hall", 8.0, 0.42, 12)


def union_station():
    # The station, 1927: a quarter of a kilometre of limestone on Front Street, 22 columns before a hall with a great window at each end.
    k = Kit()
    stone, trim, pane, dark = tone("us_stone", 0xDCD1BA), tone("us_trim", 0xE8DFCB), glass(0x3A474C), tone("us_dark", 0x57503F)
    roof, shed, lantern = tone("roof", 0x9C978E), tone("us_shed", 0x8C9290, 0.7), mat("am_us_glass", 0xA9C4CC, 0.15, 0.3)
    rows = [(0, 5.4, "sq"), (5.4, 11.6, "sq"), (11.6, 16, "sq")]
    for s in (-1, 1):
        lo, hi = sorted((s * 40, s * 115))
        mass(k, stone, trim, pane, (16, 65, lo, hi), rows, 5.0, 0.44, 0.5, roof, 1.5)
        lo, hi = sorted((s * 101, s * 115))
        mass(k, stone, trim, pane, (52, 67, lo, hi), [(0, 5.4, "door"), (5.4, 11.6, "sq"), (11.6, 17.4, "sq")], 4.6, 0.44, 0.5, roof, 1.6)
    mass(k, stone, trim, pane, (16, 60, -40, 40), rows, 5.0, 0.44, 0.5, roof, 0)
    F = facing(60.4, 0, 1, 0)
    k.poly(dark, F(-39, 0, 0.1), F(39, 0, 0.1), F(39, 13, 0.1), F(-39, 13, 0.1))
    for i in range(13):
        s = mix(-36, 36, i / 12)
        k.poly(pane, F(s - 1.2, 1, 0.2), F(s + 1.2, 1, 0.2), F(s + 1.2, 10, 0.2), F(s - 1.2, 10, 0.2))
        k.box(stone, (1.4, 13, 0.3), (s - 3, 0, 0.1), F)
    for i in range(22):
        k.column(trim, F, mix(-37.6, 37.6, i / 21), 5.6, 0.4, 13, 0.82, 10)
    k.box(trim, (80, 0.4, 8.4), (0, 0, 4), F)
    k.box(stone, (80, 3.0, 7.4), (0, 13, 3.6), F)
    ledge(k, trim, F, -40.6, 40.6, 15.9, 0.8, 8.2)
    k.box(stone, (78, 1.9, 1.2), (0, 16.6, 6.4), F)
    words(k, dark, F, "UNION STATION", 0, 14.0, 1.0, 7.4, 0.09, 1.3)
    # The great hall behind: a tall block with a barrel roof, a window like a Roman bath's at each end.
    mass(k, stone, trim, pane, (27, 53, -41, 41), [(17, 26.4, "sq")], 6.8, 0.4, 0.5, roof, 1.0)
    for e in (-1, 1):
        G = facing(40, e * 41.2, 0, e)
        k.poly(pane, *[G(a, b, 0.2) for a, b in [(-9, 17.4), (9, 17.4)] + [(9 * math.cos(math.pi * j / 14), 19.4 + 6.8 * math.sin(math.pi * j / 14)) for j in range(15)]])
    n = 12
    k.grid(shed, [[(40 + 12.6 * math.cos(math.pi * i / n), 27.4 + 5.0 * math.sin(math.pi * i / n), z) for i in range(n + 1)] for z in (-39, 39)], angle=60)
    for z in (-39, 39):
        k.poly(stone, *[(40 + 12.6 * math.cos(math.pi * i / n), 27.4 + 5.0 * math.sin(math.pi * i / n), z) for i in range(n + 1)])
    # The train shed, its ridges and the new glass hall across the middle of it.
    k.box(shed, (90, 7.6, 352), (-30, 0, 0))
    for i in range(9):
        x = -70 + i * 9
        k.grid(shed, [[(x - 4.4, 7.6, z), (x, 9.6, z), (x + 4.4, 7.6, z)] for z in (-174, 174)], angle=10)
    k.box(lantern, (84, 7, 44), (-31, 8, 0))
    for i in range(10):
        k.box(trim, (0.6, 7.4, 44.6), (mix(-73, 11, i / 9), 8, 0))
    maple(k, (62, 17.6, 0), 11)
    return k.node("union-station", 8.0, 0.45, 8)


def royal_york():
    # The railway's hotel across the street, 1929: limestone stepping up to a steep green copper roof, 124 m with its flagpole.
    k = Kit()
    stone, trim, pane, copper = tone("ry_stone", 0xCDBFA3), tone("ry_trim", 0xDDD2BB), glass(0x3A464B), tone("ry_copper", 0x7DA68F, 0.75)
    def body(box, y0, y1, floor=3.7, bay=4.6):
        x0, x1, z0, z1 = box
        for ax, az in SIDES:
            F = facing((x0 + x1) / 2 + ax * (x1 - x0) / 2, (z0 + z1) / 2 + az * (z1 - z0) / 2, ax, az)
            h = (z1 - z0) / 2 if ax else (x1 - x0) / 2
            k.panels(stone, lambda u, v, d: F(mix(-h, h, u), mix(y0, y1, v), d), max(1, round(2 * h / bay)), max(1, round((y1 - y0) / floor)), (0.31, 0.24), 0.3, pane)
            ledge(k, trim, F, -h, h, y1 - 0.4, 0.9, 0.6)
        k.poly(trim, (x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1))
    mass(k, stone, trim, pane, (-29, 29, -74, 73), [(0, 7.5, "arch"), (7.5, 14, "arch"), (14, 19, "sq")], 5.6, 0.5, 0.6, trim, 1.4)
    body((-9, 24, -62, 60), 19, 56)
    for z0, z1 in ((-72, -56), (-30, -14), (32, 48), (57, 72)):
        body((-14, 28, z0, z1), 19, 60)
        hipped(k, copper, (-14, 28, z0, z1), 60.6, 68, 6)
    body((-8, 16, -12, 54), 56, 86)
    body((-5, 13, 1, 32), 86, 95)
    hipped(k, copper, (-9, 17, -13, 55), 86.6, 90, 3.4)
    for x, z in ((-7, -10), (15, -10), (-7, 52), (15, 52)):
        k.box(stone, (4, 7, 4), (x, 86, z))
        hipped(k, copper, (x - 2.2, x + 2.2, z - 2.2, z + 2.2), 93, 97.5, 2.1)
    hipped(k, copper, (-6, 14, 0, 33), 95.6, 110, 8.6)
    for ax, az in SIDES:
        for i in ((-9, 0, 9) if ax else (-4, 4)):
            F = facing(4 + ax * 9, 16.5 + az * 15.6, ax, az)
            k.box(stone, (3, 4.4, 2.4), (i, 95.6, -0.8), F)
            k.poly(pane, F(i - 0.9, 96.2, 0.45), F(i + 0.9, 96.2, 0.45), F(i + 0.9, 99, 0.45), F(i - 0.9, 99, 0.45))
            k.poly(copper, F(i - 1.8, 100, 0.5), F(i + 1.8, 100, 0.5), F(i, 102.6, 0.5))
    k.box(copper, (3.5, 4, 14), (4, 110, 16.5))
    maple(k, (4, 114, 16.5), 12)
    G = facing(13.2, 16.5, 1, 0)
    words(k, mat("am_ry_red", 0xD63A32, 0.4, 0, 0xFF4A3C, 0.9), G, "HOTEL", 0, 88.6, 2.6, 0.7, 0.2)
    F = facing(29, 0, 1, 0)
    k.box(tone("ry_canopy", 0x3E4A44), (26, 1.0, 5), (0, 5.4, 2.2), F)
    return k.node("royal-york", 9.0, 0.45, 8)


def gooderham():
    # The flatiron, 1892: a wedge of red brick between Front and Wellington, a green cone over its round prow, and across its back a painted wall that seems to be pinned up.
    k = Kit()
    brick, trim, pane, copper = tone("gd_brick", 0xA04A35), tone("gd_trim", 0xB98C66), glass(0x2F3A40), tone("gd_copper", 0x7FAE96, 0.7)
    base = tone("gd_base", 0xA79276)
    plan = [(16.2, 2.6), (16.2, 6.6), (-19, 8), (-19, -8)]
    c = (-6, 1)
    levels = [(0, 4.2, "door"), (4.2, 7.9, "sq"), (7.9, 11.6, "sq"), (11.6, 15.6, "arch")]
    for i in (1, 3):
        F, h = wall(plan[i], plan[(i + 1) % 4], c)
        front(k, base, trim, pane, F, -h, h, levels[:1], 3.2, 0.5, 0.4)
        front(k, brick, trim, pane, F, -h, h, levels[1:], 3.2, 0.44, 0.35)
        k.cornice(trim, F, -h, h, [(0, 15.4), (0.4, 15.8), (0.9, 16.4), (0.9, 16.9), (-0.4, 17)], False)
        # The mansard with its dormers.
        k.poly(copper, F(-h, 16.9, 0.2), F(h, 16.9, 0.2), F(h, 20.6, -1.6), F(-h, 20.6, -1.6))
        for j in range(5):
            s = mix(-h + 4, h - 5, j / 4)
            k.box(brick, (2.2, 2.6, 1.6), (s, 17, -0.4), F)
            k.poly(pane, F(s - 0.7, 17.5, 0.45), F(s + 0.7, 17.5, 0.45), F(s + 0.7, 19.2, 0.45), F(s - 0.7, 19.2, 0.45))
            k.poly(copper, F(s - 1.4, 19.5, 0.5), F(s + 1.4, 19.5, 0.5), F(s, 21.2, 0.5))
            k.add(copper, [F(s - 1.4, 19.5, 0.5), F(s, 21.2, 0.5), F(s + 1.4, 19.5, 0.5), F(s - 1.4, 19.5, -1.4), F(s, 21.2, -1.4), F(s + 1.4, 19.5, -1.4)], [(0, 1, 4, 3), (1, 2, 5, 4)], 10)
    k.poly(tone("roof", 0x9C978E), *[(x, 20.6, z) for x, z in scaled(plan, 0.88, c)])
    # The prow.
    x, z = 16.2, 4.6
    k.turned(base, [(2.5, 0), (2.5, 4.2)], 18, (x, 0, z))
    k.turned(brick, [(2.4, 4.2), (2.4, 18.2)], 18, (x, 0, z))
    for y in (4.1, 7.8, 11.5, 15.4, 18.0):
        k.turned(trim, [(2.4, y), (2.8, y + 0.15), (2.8, y + 0.5), (2.4, y + 0.6)], 18, (x, 0, z), angle=25)
    for f, y in enumerate((0.8, 5.0, 8.7, 12.4, 16.1)):
        for t in (-0.95, 0, 0.95):
            G = facing(x + math.cos(t) * 2.42, z + math.sin(t) * 2.42, math.cos(t), math.sin(t))
            k.box(pane, (1.0, 2.1 if f < 4 else 1.4, 0.12), (0, y, 0.02), G)
            k.box(trim, (1.4, 0.24, 0.3), (0, y + (2.2 if f < 4 else 1.45), 0.05), G)
    k.turned(copper, [(3.1, 18.5), (2.7, 19.2), (1.5, 22.4), (0.5, 25.4), (0.1, 26.4)], 18, (x, 0, z), angle=40)
    k.pipe(copper, [(x, 26, z), (x, 28.4, z)], 0.07, 4)
    # The back wall's mural: the front of a house, its edges curling away from the brick.
    F = facing(-19, 0, -1, 0)
    k.poly(brick, F(-8, 0), F(8, 0), F(8, 20.6), F(-8, 20.6))
    paint, sky = tone("gd_paint", 0xC47A58), tone("gd_sky", 0x8FB6C6)
    k.poly(sky, *[F(a, b, 0.05) for a, b in ((-6.4, 4.6), (5.6, 4.0), (6.4, 9), (6.0, 18.6), (2.6, 19.2), (-1.2, 18.0), (-5.4, 19.0), (-6.8, 13.5))])
    k.poly(paint, *[F(a, b, 0.09) for a, b in ((-5.6, 5.2), (5.0, 4.8), (5.6, 9.4), (5.2, 17.4), (1.8, 17.9), (-1.6, 16.8), (-4.8, 17.8), (-6.0, 13.0))])
    for i in range(5):
        for j in range(4):
            s, y = mix(-4.2, 4.2, i / 4), 5.8 + j * 2.9
            k.box(trim, (1.3, 2.0, 0.05), (s, y, 0.1), F)
            k.box(pane, (0.9, 1.6, 0.05), (s, y + 0.2, 0.13), F)
    return k.node("gooderham-building", 4.0, 0.45, 14)


def rom():
    # The museum, 1914 and 1933: buff brick wings, and burst out of their north side the Crystal of 2007, five leaning blocks of aluminium slashed with windows.
    k = Kit()
    stone, trim, pane, roof = tone("rm_stone", 0xC4AE88), tone("rm_trim", 0xD9CBB0), glass(0x334046), tone("roof", 0x9C978E)
    alu, alu2, slash = tone("rm_alu", 0xB9BFC3, 0.42, 0.45), tone("rm_alu2", 0xA2A9AE, 0.45, 0.45), mat("am_rm_glass", 0x2B4350, 0.1, 0.5)
    rows = [(0, 6.5, "sq"), (6.5, 14, "arch"), (14, 20, "sq")]
    for box in ((-78, 24, -58, -32), (-78, -18, 20, 47), (-62, -27, -32, 20), (-18, 62, 26, 46)):
        mass(k, stone, trim, pane, box, rows, 5.2, 0.42, 0.5, roof, 1.0)
        x0, x1, z0, z1 = box
        hipped(k, tone("rm_slate", 0x6C7074), (x0 + 0.4, x1 - 0.4, z0 + 0.4, z1 - 0.4), 20.6, 26, 9)
    F = facing(-8, 47, 0, 1)
    # The old front on Queen's Park: a carved gable over a tall arch.
    k.box(stone, (22, 25, 5), (0, 0, 0.5), F)
    k.arch(trim, facing(-8, 50.2, 0, 1), -6, 6, 0, 21, 0, 3.9, 12, 1.2, 1.4, 10, (0.8, 0.4), pane)
    k.poly(stone, F(-11, 25, 3), F(11, 25, 3), F(0, 32, 3))
    # Each crystal: a leaning prism ( its foot, its top ).
    def crystal(foot, top, m, cuts):
        c = [sum(p[i] for p in foot + top) / (len(foot) + len(top)) for i in range(3)]
        n = len(foot)
        k.poly(m, *top)
        for i in range(n):
            a, b, d, e = foot[i], foot[(i + 1) % n], top[(i + 1) % n], top[i]
            k.poly(m, a, b, d, e)
            at = lambda u, v, a=a, b=b, d=d, e=e: tuple(mix(mix(a[q], b[q], u), mix(e[q], d[q], u), v) for q in range(3))  # noqa: E731
            u_ = [b[q] - a[q] for q in range(3)]
            v_ = [e[q] - a[q] for q in range(3)]
            w = [u_[1] * v_[2] - u_[2] * v_[1], u_[2] * v_[0] - u_[0] * v_[2], u_[0] * v_[1] - u_[1] * v_[0]]
            s = math.sqrt(sum(q * q for q in w)) or 1
            mid = at(0.5, 0.5)
            s = s if sum(w[q] * (mid[q] - c[q]) for q in range(3)) > 0 else -s
            out = [q / s * 0.12 for q in w]
            for (u0, v0, u1, v1, t) in cuts[i % len(cuts)]:
                pts = [at(u0, v0), at(min(0.98, u0 + t), v0), at(u1, v1), at(max(0.02, u1 - t), v1)]
                k.poly(slash, *[tuple(p[q] + out[q] for q in range(3)) for p in pts])
            for j in range(1, 6):
                k.pipe(alu2, [tuple(at(0.0, j / 6)[q] + out[q] * 0.3 for q in range(3)), tuple(at(1.0, j / 6)[q] + out[q] * 0.3 for q in range(3))], 0.05, 3, caps=False)
    A = [[(0.1, 0.1, 0.62, 0.86, 0.1), (0.5, 0.06, 0.8, 0.5, 0.07)], [(0.2, 0.9, 0.9, 0.2, 0.08)], [(0.15, 0.2, 0.85, 0.46, 0.2), (0.3, 0.6, 0.7, 0.9, 0.08)], [(0.6, 0.12, 0.2, 0.9, 0.09)]]
    crystal([(34, 0, 8), (66, 0, 4), (66, 0, 26), (36, 0, 24)], [(26, 34, 0), (79, 26, 10), (72, 39, 34), (40, 36, 22)], alu, A)
    crystal([(30, 0, -26), (58, 0, -22), (64, 0, -2), (36, 0, 2)], [(38, 30, -34), (71, 22, -14), (60, 36, 8), (24, 33, -2)], alu2, A[1:] + A[:1])
    crystal([(22, 0, -46), (50, 0, -44), (54, 0, -26), (26, 0, -24)], [(16, 33, -40), (62, 26, -52), (58, 31, -14), (28, 36, -20)], alu, A[2:] + A[:2])
    crystal([(4, 14, -34), (30, 14, -36), (34, 14, -18), (6, 14, -16)], [(-18, 27, -54), (38, 30, -27), (34, 38, -18), (-12, 34, -14)], alu2, A)
    crystal([(4, 0, 4), (32, 0, 2), (32, 0, 24), (6, 0, 24)], [(3, 32, 4), (30, 37, 3), (36, 30, 20), (4, 33, 22)], alu, A[3:] + A[:3])
    G = facing(66, 12, 1, 0)
    k.box(slash, (9, 4.4, 0.6), (0, 0, 0.4), G)
    return k.node("royal-ontario-museum", 9.0, 0.5, 10)


def casa_loma():
    # The castle on the hill, 1914: grey stone, red tiles, two towers that don't match, and a garden under its south terrace.
    k = Kit()
    stone, trim, pane, tile = tone("cl_stone", 0xA79C8A), tone("cl_trim", 0xD3C6A8), glass(0x2F3A3F), tone("cl_tile", 0xA8583F, 0.8)
    rows = [(0, 5, "arch"), (5, 10, "sq"), (10, 14, "sq")]
    for box, y in (((-14, 13, -26, 24), 21), ((-22, 8, -36, -22), 20), ((-20, 12, 18, 36), 20)):
        mass(k, stone, trim, pane, box, rows, 4.2, 0.46, 0.45, None, 0)
        gabled(k, stone, tile, box, 14, y + 1.5, "z" if box[1] - box[0] < box[3] - box[2] else "x")
    for z in (-14, 2, 14):
        F = facing(13.4, z, 1, 0)
        k.poly(stone, F(-3.6, 13), F(3.6, 13), F(3.6, 15), F(0, 20.5), F(-3.6, 15))
        k.add(tile, [F(-4, 14.8, 0.2), F(0, 21, 0.2), F(4, 14.8, 0.2), F(-4, 14.8, -9), F(0, 21, -9), F(4, 14.8, -9)], [(0, 1, 4, 3), (1, 2, 5, 4)], 10)
        k.box(pane, (2.2, 2.4, 0.1), (0, 14, 0.05), F)
        k.box(trim, (2.8, 0.3, 0.4), (0, 16.5, 0.05), F)
    # The Scottish tower, with a smaller one on its shoulder, and the Norman one.
    for (x, z), r, y1, small in (((19, -18), 5.8, 31, True), ((10, 32), 5.6, 24, False)):
        k.turned(stone, [(r * 1.05, 0), (r, 1.2), (r, y1 - 2.4), (r * 1.16, y1 - 1.2), (r * 1.16, y1)], 20, (x, 0, z), angle=30)
        k.turned(trim, [(r * 1.0, y1 - 0.3), (0.1, y1 - 0.3)], 20, (x, 0, z))
        for i in range(12):
            t = TAU * i / 12
            G = facing(x + math.cos(t) * r * 1.14, z + math.sin(t) * r * 1.14, math.cos(t), math.sin(t))
            k.box(stone, (1.7, 1.4, 0.6), (0, y1, -0.3), G)
            if i % 2 == 0:
                G = facing(x + math.cos(t) * r, z + math.sin(t) * r, math.cos(t), math.sin(t))
                for y in range(4, int(y1) - 5, 5):
                    k.box(pane, (0.9, 2.3, 0.12), (0, y, 0.03), G)
                    k.box(trim, (1.3, 0.25, 0.25), (0, y + 2.4, 0.03), G)
        if small:
            k.turned(stone, [(2.2, y1 - 8), (2.2, y1 + 3.5)], 14, (x + 4.2, 0, z - 3.4))
            k.turned(tile, [(2.7, y1 + 3.4), (0.06, y1 + 9)], 14, (x + 4.2, 0, z - 3.4), angle=50)
        else:
            k.turned(tile, [(r * 0.96, y1 + 0.6), (0.08, y1 + 8.4)], 20, (x, 0, z), angle=50)
    for x, z in ((-13, -12), (-13, 8), (13, -8)):
        k.box(tone("cl_chim", 0x9A6B52), (2.0, 7, 1.4), (x * 0.4, 18, z))
    k.box(stone, (10, 2.6, 64), (22, 0, 4))
    rail(k, trim, facing(27, 4, 1, 0), -32, 32, 2.6, 1.0, 0, 1.0)
    maple(k, (19, 31, -18), 8)
    return k.node("casa-loma", 5.0, 0.42, 14)


def legislature():
    # Ontario's Parliament, 1893, at the head of University Avenue: pink sandstone, round arches, a great roof between two domed towers.
    k = Kit()
    stone, trim, pane, slate = tone("ol_stone", 0xAD7763), tone("ol_trim", 0x96604E), glass(0x2C363B), tone("ol_slate", 0x5F6A66, 0.8)
    copper, dark = tone("ol_copper", 0x7E9F8F, 0.75), tone("shade", 0x3B2C22)
    rows = [(0, 6, "sq"), (6, 12.5, "arch"), (12.5, 18.4, "arch")]
    for e in (-1, 1):
        lo, hi = sorted((e * 18, e * 73))
        mass(k, stone, trim, pane, (22, 46, lo, hi), rows, 5, 0.46, 0.5, None, 0)
        hipped(k, slate, (21.5, 46.5, lo - 0.5, hi + 0.5), 18.4, 28.5)
        lo, hi = sorted((e * 56, e * 74))
        mass(k, stone, trim, pane, (24, 52, lo, hi), rows + [(18.4, 23, "arch")], 4.6, 0.46, 0.5, None, 0)
        hipped(k, slate, (23.4, 52.6, lo - 0.6, hi + 0.6), 23, 34)
        mass(k, stone, trim, pane, (-58, 22, e * 28 - 11, e * 28 + 11), rows, 5, 0.46, 0.5, None, 0)
        hipped(k, slate, (-58, 22, e * 28 - 11.5, e * 28 + 11.5), 18.4, 27)
        # The towers by the door.
        x, z = 50, e * 15
        mass(k, stone, trim, pane, (x - 6, x + 6, z - 6, z + 6), [(0, 6, "sq"), (6, 12.5, "arch"), (12.5, 19, "arch"), (19, 25, "arch"), (25, 32.5, "arch")], 6, 0.42, 0.6, None, 0)
        k.band(trim, oblong(x - 6, x + 6, z - 6, z + 6), [(0, 32), (0.9, 32.6), (0.9, 33.4), (0, 33.6)])
        cupola(k, copper, (x, z), 6.6, 33.4, 7.4, 8, copper, 5.2, copper, 16, 1.0, 0.45)
        for sx in (-1, 1):
            for sz in (-1, 1):
                k.turned(stone, [(1.0, 28), (1.0, 34.5)], 8, (x + sx * 6, 0, z + sz * 6))
                k.turned(copper, [(1.2, 34.5), (0.9, 36), (0.05, 37.6)], 8, (x + sx * 6, 0, z + sz * 6), angle=40)
    mass(k, stone, trim, pane, (20, 52, -10, 10), rows + [(18.4, 26, "arch")], 5, 0.46, 0.6, None, 0)
    hipped(k, slate, (19, 53, -11, 11), 26, 43, 8.5)
    F = facing(56.5, 0, 1, 0)
    k.box(stone, (20, 9, 5), (0, 0, -2.4), F)
    for s in (-6, 0, 6):
        k.poly(dark, *[F(s + a, b, 0.14) for a, b in [(-2.3, 0.2), (2.3, 0.2), (2.3, 4.4)] + [(2.3 * math.cos(math.pi * j / 10), 4.4 + 2.3 * math.sin(math.pi * j / 10)) for j in range(1, 10)] + [(-2.3, 4.4)]])
        k.grid(trim, [[F(s + math.cos(math.pi * j / 10) * r, 4.4 + math.sin(math.pi * j / 10) * r, d) for j in range(11)] for r, d in ((2.3, 0.1), (2.3, 0.5), (3.0, 0.5), (3.0, 0.1))], angle=30)
    G = facing(52.2, 0, 1, 0)
    k.poly(stone, G(-9, 25.6), G(9, 25.6), G(0, 36))
    k.poly(pane, *disc(G, 3.0, 0.1, 0, 22, 20))
    for i in range(7):
        k.box(trim, (18, 0.24 * (7 - i), 0.5), (0, 0, 0.4 + i * 0.5), F)
    mass(k, stone, trim, pane, (-30, 20, -10, 10), rows, 5, 0.46, 0.5, slate, 0.6)
    for x, z in ((9, 8), (9, -8)):
        cupola(k, copper, (x, z), 2.4, 28, 4, 8, copper, 2)
        k.turned(stone, [(2.4, 18), (2.4, 28)], 10, (x, 0, z))
    maple(k, (36, 43, 0), 10)
    return k.node("ontario-legislature", 7.0, 0.42, 10)


def st_james():
    # The cathedral on King Street, 1853: yellow brick, a green copper spire 93 m high, Canada's tallest building till 1931.
    k = Kit()
    brick, trim, pane, copper = tone("sj_brick", 0xC9B083), tone("sj_trim", 0xB59C72), glass(0x2E363C), tone("sj_copper", 0x77A08C, 0.75)
    slate = tone("sj_slate", 0x6B7072)
    from india import niches
    for z, z1, y0, y1 in ((9.5, 15, 0, 9), (0, 9.5, 9, 19)):
        for e in (-1, 1):
            w = z1 if y0 == 0 else 9.5
            F = facing(-7, e * w, 0, e)
            niches(k, brick, pane, F, -27, 27, y0, y1, 9, 0.42, 0.6, 0.2)
            for i in range(10):
                k.box(trim, (0.9, y1 - y0, 1.0 if y0 == 0 else 0.5), (-27 + i * 6, y0, 0.3), F)
            ledge(k, trim, F, -27, 27, y1 - 0.4, 0.6, 0.4)
    for e in (-1, 1):
        k.poly(slate, (-34, 9, e * 15.4), (20, 9, e * 15.4), (20, 12.5, e * 9.4), (-34, 12.5, e * 9.4))
        for x in (-34, 20):
            k.poly(brick, (x, 0, e * 9.5), (x, 0, e * 15), (x, 9, e * 15), (x, 12.5, e * 9.5))
        k.poly(slate, (-34.4, 19, e * 10), (20, 19, e * 10), (20, 28.5, 0), (-34.4, 28.5, 0))
    for x, ax in ((-34, -1), (20, 1)):
        F = facing(x, 0, ax, 0)
        k.poly(brick, F(-9.5, 0), F(9.5, 0), F(9.5, 19), F(0, 28.3), F(-9.5, 19))
        if ax < 0:
            niches(k, brick, pane, facing(-34.4, 0, -1, 0), -3.4, 3.4, 4, 19, 1, 0.8, 0.3, 0.05)
    # The tower and its spire.
    x = 25.5
    for y0, y1, r in ((0, 16, 5.0), (16, 29, 4.8), (29, 45, 4.6)):
        for ax, az in SIDES:
            G = facing(x + ax * r, az * r, ax, az)
            niches(k, brick, pane, G, -r, r, y0, y1, 1 if y0 < 29 else 2, 0.36 if y0 < 29 else 0.5, 0.8, 0.0 if y0 == 0 else 0.16)
            for e in (-1, 1):
                k.box(trim, (1.3, y1 - y0, 0.9), (e * (r - 0.2), y0, 0.2), G)
            ledge(k, trim, G, -r, r, y1 - 0.4, 0.7, 0.5)
    for sx in (-1, 1):
        for sz in (-1, 1):
            k.box(trim, (1.6, 6, 1.6), (x + sx * 4.7, 45, sz * 4.7))
            k.turned(copper, [(1.1, 51), (0.05, 58)], 8, (x + sx * 4.7, 0, sz * 4.7))
    k.turned(copper, [(4.9, 45.4), (4.3, 50), (2.2, 70), (0.12, 90)], 8, (x, 0, 0), turn=TAU / 16, angle=20)
    for ax, az in SIDES:
        G = facing(x + ax * 4.2, az * 4.2, ax, az)
        k.poly(copper, G(-1.6, 46), G(1.6, 46), G(1.6, 50), G(0, 53.6), G(-1.6, 50))
        k.poly(pane, G(-0.9, 46.6, 0.06), G(0.9, 46.6, 0.06), G(0.9, 49.6, 0.06), G(0, 51.6, 0.06), G(-0.9, 49.6, 0.06))
    k.pipe(copper, [(x, 89.5, 0), (x, 93, 0)], 0.1, 4)
    k.box(copper, (0.15, 0.2, 1.4), (x, 91.6, 0))
    return k.node("st-james-cathedral", 5.0, 0.42, 14)


def roy_thomson():
    # The concert hall, 1982: a drum in a skirt of diamond panes that slope in to a round grey roof.
    k = Kit()
    pane, steel, conc, roof = mat("am_rt_glass", 0x4A6B7C, 0.1, 0.5), tone("rt_steel", 0xC3CACD, 0.4, 0.3), tone("rt_conc", 0xB4B0A7), tone("rt_roof", 0x8F9494)
    N = 40
    prof = [(36, 0.6), (36.5, 5), (35, 10), (31, 15.5), (25, 20), (20, 22.5)]
    rows = [[(math.cos(TAU * (i + (j % 2) / 2) / N) * r, y, math.sin(TAU * (i + (j % 2) / 2) / N) * r) for i in range(N)] for j, (r, y) in enumerate(prof)]
    faces, verts = [], [p for r in rows for p in r]
    for j in range(len(rows) - 1):
        for i in range(N):
            a, b, c, d = j * N + i, j * N + (i + 1) % N, (j + 1) * N + i, (j + 1) * N + (i + 1) % N
            if j % 2:
                faces += [(a, b, d), (a, d, c)]
            else:
                faces += [(a, b, c), (b, d, c)]
            p, q, r, s = verts[a], verts[b], verts[c], verts[d]
            for u, v in ((p, q), (p, r), (q, r) if j % 2 == 0 else (p, s)):
                k.pipe(steel, [u, v], 0.13, 3, caps=False)
    k.add(pane, verts, faces, 10)
    k.turned(conc, [(37.6, 0), (37.6, 0.8), (36, 0.8)], N, angle=20)
    k.turned(roof, [(20.4, 22.3), (20.4, 25.6), (19.4, 26.2), (0.1, 27.4)], N, angle=30)
    k.turned(steel, [(20.6, 25.2), (21.0, 25.6), (20.6, 26)], N)
    F = facing(36.6, 0, 1, 0)
    k.box(steel, (14, 0.5, 6), (0, 4.6, 2), F)
    k.box(conc, (24, 0.5, 9), (0, 0, 3), F)
    return k.node("roy-thomson-hall", 7.0, 0.5, 12)


def ocad():
    # The art college's Table Top, 2004: a white box speckled with black windows, 26 m up on twelve coloured pencils.
    k = Kit()
    white, black, red = tone("oa_white", 0xF4F4F1, 0.7), tone("oa_black", 0x1E2022, 0.5), tone("oa_red", 0xC9342E)
    pane = glass(0x40525A)
    rnd = random.Random(4)
    x, z, y0, y1 = 15.5, 42.0, 26.0, 35.0
    k.box(white, (2 * x, y1 - y0, 2 * z), (0, y0, 0))
    for ax, az in SIDES:
        F = facing(ax * x, az * z, ax, az)
        h = z if ax else x
        for _ in range(46 if ax else 18):
            s, y, w = rnd.uniform(-h + 1.2, h - 1.2), y0 + rnd.randrange(7) * 1.2 + 0.4, rnd.choice((1.0, 1.0, 1.0, 2.0))
            k.box(black if rnd.random() < 0.6 else pane, (w, 1.0, 0.08), (s, y, 0.0), F)
    for _ in range(26):
        k.box(black, (rnd.choice((1, 2)), 0.08, rnd.choice((1, 2))), (rnd.uniform(-x + 2, x - 2), y0 - 0.06, rnd.uniform(-z + 2, z - 2)))
    tones = [0xE34B35, 0xF2C22E, 0x3E9A54, 0x2B2C2E, 0x3D79C0, 0xB05FA8, 0xE34B35, 0xF08A2B, 0x55A8C8, 0x2B2C2E, 0xF2C22E, 0x3E9A54]
    for i in range(6):
        for e in (-1, 1):
            j = i * 2 + (e > 0)
            m = tone("oa_leg%d" % j, tones[j], 0.55)
            zc = mix(-35, 35, i / 5)
            foot, top = (e * rnd.uniform(9, 13), 0, zc + rnd.uniform(-4, 4)), (e * rnd.uniform(5, 11), y0, zc + rnd.uniform(-3, 3))
            k.pipe(m, [tuple(mix(foot[q], top[q], t) for q in range(3)) for t in (0, 0.1, 0.92, 1)], [0.2, 0.52, 0.52, 0.3], 8)
    # The red stair up through it (the brick school beneath is the map's).
    k.box(red, (4.6, y0, 3.4), (-5, 0, 6), None)
    return k.node("ocad", 7.0, 0.5, 14)


def princes_gates():
    # The way into the Exhibition grounds, 1927: a triumphal arch with a winged Victory on it, nine columns to either side for the nine provinces, a pylon at each end.
    k = Kit()
    stone, trim = tone("pg_stone", 0xD6CCB6), tone("pg_trim", 0xE4DCCA)
    for ax in (1, -1):
        F = facing(ax * 3.4, 0, ax, 0)
        k.arch(stone, F, -9, 9, 0, 15.5, 0, 4.0, 8.2, 0, 3.4, 14, (0.8, 0.4))
        for s in (-7.2, 7.2):
            for d in (-1, 1):
                k.column(trim, F, s + d * 1.0, 1.6, 2.4, 12.4, 0.62, 10)
            k.box(stone, (4.2, 2.4, 3), (s, 0, 1.2), F)
            k.box(trim, (4.4, 1.8, 3), (s, 12.4, 1.2), F)
        ledge(k, trim, F, -9.6, 9.6, 14.6, 1.0, 1.4)
        k.box(stone, (13, 3.0, 1), (0, 15.6, -0.6), F)
    k.box(stone, (6.8, 3.6, 13), (0, 15.5, 0))
    k.poly(stone, (-3.4, 15.5, -9), (3.4, 15.5, -9), (3.4, 15.5, 9), (-3.4, 15.5, 9))
    for e in (-1, 1):
        k.poly(stone, (-3.4, 0, e * 9), (3.4, 0, e * 9), (3.4, 15.5, e * 9), (-3.4, 15.5, e * 9))
    # Victory on a ship's prow, her wings up, a lamp and a leaf in her hands.
    k.box(trim, (4.6, 1.6, 2.4), (0.8, 19.1, 0), None, 0.7)
    statue(k, trim, (0.8, 20.6, 0), 7.2, 0, True)
    for e in (-1, 1):
        k.add(trim, [(0.2, 25.6, e * 0.5), (-1.6, 31.0, e * 3.6), (-2.2, 28.0, e * 4.2), (-1.4, 23.4, e * 1.6)], [(0, 1, 2, 3)], 60)
        k.pipe(trim, [(0.8, 25.8, e * 0.9), (1.6, 27.6, e * 1.6), (1.6, 29.0, e * 1.6)], 0.25, 5)
        for i in range(9):
            z = e * mix(12.2, 40, i / 8)
            bend = -((abs(z) - 9) / 32) ** 2 * 3.0
            F = facing(bend, z, 1, 0)
            for d in (-1.0, 1.0):
                k.column(trim, F, 0, d * 1.4, 0.8, 8.4, 0.5, 10)
        for i in range(8):
            z0, z1 = e * mix(10, 42, i / 8), e * mix(10, 42, (i + 1) / 8)
            b0, b1 = (-((abs(z) - 9) / 32) ** 2 * 3.0 for z in (z0, z1))
            for y, h, w in ((0, 0.8, 2.6), (8.4, 1.8, 2.3), (10.2, 0.4, 2.8)):
                c = ((b0 + b1) / 2, y, (z0 + z1) / 2)
                k.box(stone if y != 10.2 else trim, (2 * w, h, abs(z1 - z0) + 0.1), c)
        k.box(stone, (7, 12.4, 6), (-3.2, 0, e * 44.4))
        k.box(trim, (7.8, 0.9, 6.8), (-3.2, 12.0, e * 44.4))
        k.box(stone, (4.6, 2.2, 4), (-3.2, 12.9, e * 44.4), None, 0.7)
        maple(k, (-3.2, 15, e * 44.4), 8)
    return k.node("princes-gates", 5.0, 0.48, 14)


def toronto_arena():
    # The arena by the station, 1999: glass and pale metal behind two of the old postal building's carved stone walls.
    k = Kit()
    stone, trim, pane, metal, roof = tone("sb_stone", 0xD2C6AC), tone("sb_trim", 0xE2D8C2), glass(0x34505C), tone("sb_metal", 0xB9BEBE, 0.5, 0.2), tone("sb_roof", 0xD9DBD8, 0.7)
    screen = mat("am_sb_screen", 0xC8262C, 0.4, 0, 0xE0353B, 0.7)
    mass(k, stone, trim, pane, (-64, 66, -66, 66), [(0, 6, "sq"), (6, 12, "sq")], 7.0, 0.6, 0.5, roof, 1.6)
    block(k, metal, pane, oblong(-50, 56, -60, 60), 12, 26, 6.0, 4.6, (0.08, 0.2), 0.3, roof, 1.0)
    n = 16
    rows = [[(x, 27 + 9.5 * math.sin(math.pi * i / n) ** 0.8, mix(-60, 60, i / n)) for i in range(n + 1)] for x in (-48, 54)]
    k.grid(roof, rows, angle=60)
    for x in (-48, 54):
        k.poly(metal, *[(x, 27 + 9.5 * math.sin(math.pi * i / n) ** 0.8, mix(-60, 60, i / n)) for i in range(n + 1)])
    for i in range(1, 6):
        k.pipe(metal, [(mix(-48, 54, i / 6), y + 0.3, z) for _, y, z in rows[0]], 0.4, 4, caps=False)
    for ax, az, w in ((-1, 0, 60), (0, 1, 50)):
        F = facing(-64 if ax else 0, 66 if az else 0, ax, az)
        k.box(pane, (w, 22, 4), (0, 0, 1), F)
        for i in range(9):
            k.box(metal, (0.4, 22.4, 0.5), (mix(-w / 2, w / 2, i / 8), 0, 3.2), F)
        k.box(screen, (24, 9, 0.6), (0, 11, 3.4), F)
        words(k, mat("am_sb_lit", 0xFFFFFF, 0.4, 0, 0xFFFFFF, 0.8), F, "ARENA", 0, 13.6, 3.4, 4.0, 0.16)
    return k.node("toronto-arena", 12.0, 0.5, 8)


def st_lawrence_market():
    # The south market, 1845 and 1904: red brick, a wide arch over the door, a barn of a roof with a lantern along it.
    k = Kit()
    brick, trim, pane, roof = tone("sl_brick", 0x9E4E38), tone("sl_trim", 0xCDB896), glass(0x34414A), tone("sl_roof", 0x6E7577)
    mass(k, brick, trim, pane, (-53, 53, -22, 22), [(0, 7, "arch"), (7, 12.5, "arch")], 5.2, 0.5, 0.5, None, 0)
    gabled(k, brick, roof, (-53, 53, -22, 22), 12.5, 21, "x")
    k.box(pane, (92, 2.4, 6), (0, 19.4, 0))
    gabled(k, trim, roof, (-46, 46, -3.4, 3.4), 21.8, 24, "x")
    F = facing(54.5, 0, 1, 0)
    k.box(brick, (17, 17, 4), (0, 0, -1), F)
    k.arch(brick, facing(56.7, 0, 1, 0), -8.5, 8.5, 0, 17, 0, 5.2, 7.4, 0, 1.2, 14, (0.9, 0.35), pane)
    k.poly(brick, F(-8.5, 17, 1), F(8.5, 17, 1), F(0, 22.6, 1))
    k.pipe(trim, [F(-8.8, 16.9, 1.1), F(0, 22.9, 1.1), F(8.8, 16.9, 1.1)], 0.35, 4)
    for e in (-1, 1):
        k.box(brick, (4, 19, 4), (e * 10.2, 0, -0.4), F)
        k.box(trim, (4.6, 0.8, 4.6), (e * 10.2, 19, -0.4), F)
    k.box(tone("sl_sign", 0x24503A), (13, 1.5, 0.3), (0, 13.6, 2.5), F)
    words(k, tone("sl_let", 0xF2E8CF), F, "ST LAWRENCE MARKET", 0, 14.0, 0.66, 2.75, 0.05, 1.0)
    return k.node("st-lawrence-market", 6.0, 0.45, 12)


BUILD = {"toronto-stadium": toronto_stadium, "toronto-city-hall": toronto_city_hall, "old-city-hall": old_city_hall, "union-station": union_station, "royal-york": royal_york, "gooderham-building": gooderham, "royal-ontario-museum": rom,
         "casa-loma": casa_loma, "ontario-legislature": legislature, "st-james-cathedral": st_james, "roy-thomson-hall": roy_thomson, "ocad": ocad, "princes-gates": princes_gates, "toronto-arena": toronto_arena, "st-lawrence-market": st_lawrence_market}

if __name__ == "__main__":
    make(BUILD, sys.argv[1:])

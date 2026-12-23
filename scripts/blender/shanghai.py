"""Shanghai's best-known buildings for City Drive, one file each, which stand wherever a place is built
round them from the open map (src/drive-app/city/icon-places.js says where, and which mapped buildings
each takes the place of).

    ~/bl/bin/python scripts/blender/shanghai.py OUT_DIR [id ...]
    node scripts/pack-ride-art.mjs --light --to drive/public/cities/kit/icons OUT_DIR/*.glb

Each is worked from its own footprint on the open map (metres, y up, +x along the heading
icon-places.js gives it, +z to the right of that), its known height, and what it's known to look like.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit, mix  # noqa: E402
from tokyo import SIDES, facing, gabled, hall, skirt  # noqa: E402
from vancouver import block, glass, oblong, wall  # noqa: E402
from india import dome, hip, niches, solid  # noqa: E402


def stone(name, tone, rough=0.92):
    return mat("cn_" + name, tone, rough)


def metal(name, tone, rough=0.35, shine=0.6):
    return mat("cn_" + name, tone, rough, shine)


def loft(k, m, rows, angle=30, caps=False):
    """A skin through [ ( y, [ ( x, z ) ] ) ], each ring as many points."""
    k.grid(m, [[(x, y, z) for x, z in ring] for y, ring in rows], True, angle, caps)


def turned(pts, a):
    c, s = math.cos(a), math.sin(a)
    return [(x * c - z * s, x * s + z * c) for x, z in pts]


def rounded(n, r, soft=0.2, notch=None):
    """A triangle with soft corners, as polar points: ( angle, reach )."""
    out = []
    for i in range(n):
        a = TAU * i / n
        q = r * (1 - soft * 0.5 + soft * 0.5 * math.cos(3 * a))
        if notch and abs((a - notch + math.pi) % TAU - math.pi) < 0.09:
            q *= 0.9
        out.append((math.cos(a) * q, math.sin(a) * q))
    return out


def columns(k, m, F, s0, s1, y0, y1, n, r, d=0.0, sides=8):
    for i in range(n):
        k.column(m, F, mix(s0, s1, i / max(1, n - 1)), d, y0, y1, r, sides)


# ------------------------------------------------------------------ across the river

def shanghai_tower():
    # 632 m: a soft triangle turning a third of the way round as it goes up, a seam down one edge, nine stacked zones, its top cut in a spiral.
    k = Kit()
    skin, band, dark, base = glass(0x9DB3BE), metal("tower_band", 0xC9D2D4), glass(0x6E8794), stone("tower_base", 0xC4C3BD, 0.7)
    cx, cz, n = 6.0, -4.0, 48
    size = lambda y: 43.5 * math.exp(-0.88 * (y / 632) ** 1.12) if y > 0 else 43.5  # noqa: E731
    at = lambda y: [(cx + x, cz + z) for x, z in turned(rounded(n, size(y), 0.2, 0.0), math.radians(120) * y / 632 + 0.4)]  # noqa: E731
    zones = [0, 38, 104, 170, 236, 302, 368, 434, 500, 560]
    for z0, z1 in zip(zones, zones[1:]):
        steps = max(3, round((z1 - z0 - 7) / 9))
        loft(k, skin, [(mix(z0, z1 - 7, i / steps), at(mix(z0, z1 - 7, i / steps))) for i in range(steps + 1)], 50)
        loft(k, dark, [(z1 - 7, at(z1 - 7)), (z1 - 1.2, at(z1 - 1.2))], 50)
        for y in (z1 - 7.2, z1 - 1.4):
            loft(k, band, [(y, at(y)), (y, [(cx + (x - cx) * 1.02, cz + (z - cz) * 1.02) for x, z in at(y)]), (y + 1.2, [(cx + (x - cx) * 1.02, cz + (z - cz) * 1.02) for x, z in at(y + 1.2)]), (y + 1.2, at(y + 1.2))], 20)
    # Each floor's edge, as a fine line; the lines the skin's panes run up in.
    for y in range(46, 556, 9):
        loft(k, band, [(y, [(cx + (x - cx) * 1.004, cz + (z - cz) * 1.004) for x, z in at(y)]), (y + 0.7, [(cx + (x - cx) * 1.004, cz + (z - cz) * 1.004) for x, z in at(y + 0.7)])], 50)
    # The crown: open above, higher and higher round to the seam.
    top = lambda i: 578 + 54 * ((i / n) ** 1.1)  # noqa: E731
    for q in (1.0, 0.93):
        rows = []
        for t in (0, 0.33, 0.66, 1):
            rows.append([(cx + (at(mix(560, top(i), t))[i][0] - cx) * q, mix(560, top(i), t), cz + (at(mix(560, top(i), t))[i][1] - cz) * q) for i in range(n)])
        k.grid(skin if q == 1 else dark, rows, False, 50)
    for i in range(0, n, 3):
        a, b = at(560)[i], at(top(i))[i]
        k.pipe(band, [(a[0], 560, a[1]), (b[0], top(i), b[1])], 0.35, 4)
    k.poly(dark, *[(x, 566, z) for x, z in at(566)])
    block(k, base, glass(0x5B6F78), [(-40, -26), (-8, -44), (38, -46), (45, -12), (45, 32), (36, 45), (4, 44), (-38, 21), (-45, 0)], 0, 33, 6, 5.5, (0.12, 0.16), 0.5)
    return k.node("shanghai-tower", 20, 0.5, 8)


def swfc():
    # 492 m: a square prism with two opposite corners pared away on a long curve till only a blade is left, and a gap through the top of it. +x runs along the blade.
    k = Kit()
    skin, line, dark = glass(0x7F9CB4), metal("swfc_line", 0xB4C0C8), glass(0x4A6070)
    R = 42.4
    w = lambda y: 7.8 + (R * 0.985 - 7.8) * (1 - (y / 492) ** 1.55) ** 0.9 if y < 492 else 7.8  # noqa: E731
    ring = lambda y: [(R, 0), (R - w(y), w(y)), (-(R - w(y)), w(y)), (-R, 0), (-(R - w(y)), -w(y)), (R - w(y), -w(y))]  # noqa: E731
    fine = lambda y: [(mix(a[0], b[0], t), mix(a[1], b[1], t)) for a, b in zip(ring(y), ring(y)[1:] + ring(y)[:1]) for t in (0, 0.34, 0.67)]  # noqa: E731
    ys = [0] + list(range(20, 437, 13)) + [437]
    loft(k, skin, [(y, fine(y)) for y in ys], 12)
    for y in range(16, 436, 8):
        loft(k, line, [(y, [(x * 1.003, z * 1.003) for x, z in ring(y)]), (y + 0.8, [(x * 1.003, z * 1.003) for x, z in ring(y + 0.8)])], 12)
    for y in range(64, 430, 52):
        loft(k, dark, [(y, [(x * 1.009, z * 1.009) for x, z in ring(y)]), (y + 5, [(x * 1.009, z * 1.009) for x, z in ring(y + 5)])], 12)
    # The gap: narrow at its foot, wide at its head; a bridge over it.
    a, b, y0, y1 = 17.5, 25.5, 437, 482
    for sg in (-1, 1):
        inner = lambda y: sg * mix(a, b, (y - y0) / (y1 - y0))  # noqa: E731
        side = lambda y: [(sg * R, 0), (sg * (R - w(y)), w(y)), (inner(y), w(y)), (inner(y), -w(y)), (sg * (R - w(y)), -w(y))]  # noqa: E731
        loft(k, skin, [(y, side(y)) for y in (437, 448, 459, 470, 482)], 12)
    k.poly(dark, *[(x, 437, z) for x, z in ring(437)])
    loft(k, skin, [(482, ring(482)), (491, ring(491.9))], 12, True)
    k.box(line, (50, 0.8, 16), (0, 482, 0))
    for sg in (-1, 1):
        k.pipe(line, [(sg * R, 0, 0), (sg * R, 491, 0)], 0.5, 4)
    base = stone("swfc_base", 0xB9B3A8, 0.8)
    block(k, base, glass(0x55656E), [(44, -14), (14, 44), (-44, 14), (-14, -44)], 0, 18, 5, 5, (0.14, 0.2), 0.5)
    return k.node("swfc", 20, 0.5, 8)


def jin_mao():
    # 421 m: a steel pagoda, its tiers shorter the higher they are, each leaning out a little at its head, its corners cut back; a crown like a bud.
    k = Kit()
    pane, steel, pale = glass(0x7C8B94), metal("jinmao_steel", 0xB9BDBD, 0.4, 0.5), metal("jinmao_pale", 0xD6D8D5, 0.35, 0.6)

    def plan(h):
        q = [(1, -0.55), (1, 0.55), (0.88, 0.55), (0.88, 0.88), (0.55, 0.88), (0.55, 1), (-0.55, 1), (-0.55, 0.88), (-0.88, 0.88), (-0.88, 0.55), (-1, 0.55), (-1, -0.55), (-0.88, -0.55), (-0.88, -0.88), (-0.55, -0.88), (-0.55, -1), (0.55, -1), (0.55, -0.88), (0.88, -0.88), (0.88, -0.55)]
        return [(x * h, z * h) for x, z in q]

    tiers = [(0, 62, 27.5), (62, 116, 26.6), (116, 163, 25.7), (163, 204, 24.8), (204, 239, 23.8), (239, 269, 22.8), (269, 295, 21.6), (295, 317, 20.2), (317, 335, 18.6), (335, 349, 16.6), (349, 360, 14), (360, 369, 11)]
    for y0, y1, h in tiers:
        lean = h * 1.045
        loft(k, pane, [(y0, plan(h)), (mix(y0, y1, 0.8), plan(h)), (y1 - 0.5, plan(lean))], 12)
        for a, b in zip(plan(1), plan(1)[1:] + plan(1)[:1]):
            n = max(1, round(math.dist(a, b) * h / 3.2))
            for i in range(n):
                x, z = mix(a[0], b[0], i / n), mix(a[1], b[1], i / n)
                k.pipe(steel, [(x * h * 1.008, y0, z * h * 1.008), (x * h * 1.008, mix(y0, y1, 0.8), z * h * 1.008), (x * lean * 1.012, y1, z * lean * 1.012)], 0.32, 3, caps=False)
        for y, q, t in ((y1 - 0.6, lean * 1.02, 1.2), (mix(y0, y1, 0.8), h * 1.012, 0.7)):
            loft(k, pale, [(y, plan(q)), (y + t, plan(q)), (y + t, plan(q * 0.9))], 12)
        for j in range(1, max(2, int((y1 - y0) / 8))):
            y = y0 + j * (y1 - y0) * 0.8 / max(2, int((y1 - y0) / 8))
            loft(k, steel, [(y, plan(h * 1.004)), (y + 0.6, plan(h * 1.004))], 12)
        k.poly(steel, *[(x, y1, z) for x, z in plan(lean)])
    for i in range(8):
        t = TAU * (i + 0.5) / 8
        k.pipe(pale, [(math.cos(t) * r, y, math.sin(t) * r) for r, y in ((8.5, 368), (9.2, 376), (6.2, 385), (2.2, 392), (0.6, 402))], 0.5, 5, 0.25)
    k.turned(pane, [(6.4, 368), (6.6, 376), (4.0, 384), (1.2, 390)], 8, turn=TAU / 16)
    k.pipe(pale, [(0, 388, 0), (0, 420.5, 0)], 0.8, 6, 0.1)
    base = stone("jinmao_base", 0xA9A79F, 0.7)
    for x, z in ((32, 32), (32, -32), (-32, 32), (-32, -32)):
        k.poly(base, (x - 7, 9, z - 7), (x + 7, 9, z - 7), (x + 7, 9, z + 7), (x - 7, 9, z + 7))
        for sx in (-6, 6):
            for sz in (-6, 6):
                k.box(base, (1.2, 9, 1.2), (x + sx, 0, z + sz))
    return k.node("jin-mao", 14, 0.5, 8)


def oriental_pearl():
    # 468 m: three great columns on slanting legs, a big sphere low, a smaller one high, a little one over that, all in rose glass; beads between them.
    k = Kit()
    rose, frame, conc, dark, red = mat("pearl_rose", 0xA8475C, 0.22, 0.45), metal("pearl_frame", 0xC9A8AC), stone("pearl_concrete", 0xCFCBC2, 0.8), glass(0x44505A), mat("pearl_red", 0xB5303A, 0.5)

    def sphere(y, r, n=30, belt=True):
        k.ball(rose, r, (0, y, 0), (1, 1, 1), n, n // 2, 80)
        for i in range(n // 2):
            t = TAU * i / (n // 2)
            k.pipe(frame, [(math.cos(t) * r * 1.006 * math.cos(q), y + r * 1.006 * math.sin(q), math.sin(t) * r * 1.006 * math.cos(q)) for q in (-1.35, -0.9, -0.45, 0, 0.45, 0.9, 1.35)], r * 0.012, 3, caps=False)
        for q in (-0.9, -0.5, 0.5, 0.9):
            c, s = math.cos(q) * r * 1.008, math.sin(q) * r * 1.008
            k.turned(frame, [(c, y + s - r * 0.012), (c + 0.1, y + s + r * 0.012)], n)
        if belt:
            for h, t in ((-0.13, 0.05), (0.1, 0.05)):
                k.turned(conc, [(r * 0.98, y + r * h), (r * 1.04, y + r * h), (r * 1.04, y + r * (h + t)), (r * 0.98, y + r * (h + t))], n)
            k.turned(dark, [(r * 1.005, y - r * 0.09), (r * 1.005, y + r * 0.1)], n)

    legs = [(math.cos(t) * 7.6, math.sin(t) * 7.6) for t in (0.5, 0.5 + TAU / 3, 0.5 + 2 * TAU / 3)]
    for x, z in legs:
        k.turned(conc, [(4.5, 0), (4.5, 290)], 14, (x, 0, z))
        d = math.hypot(x, z)
        u, v = x / d, z / d
        # The slanting leg, from well out up to the big sphere.
        k.pipe(conc, [(u * 53, 0, v * 53), (u * 13, 76, v * 13)], 3.5, 12)
        k.ball(rose, 5.6, (u * 48.6, 8, v * 48.6), (1, 1, 1), 14, 8)
    sphere(93, 25)
    sphere(272.5, 22.5)
    for y in (134, 157, 180, 203, 226):
        k.turned(conc, [(12.9, y - 1), (13.4, y - 0.6), (13.4, y + 0.8), (12.9, y + 1.2)], 18)
        k.ball(rose, 6.0, (0, y + 3, 0), (1, 1, 1), 14, 8)
    for y in (122, 146, 169, 192, 215, 238):
        k.turned(conc, [(11.6, y), (12.4, y), (12.4, y + 1.1), (11.6, y + 1.1)], 18)
    k.turned(conc, [(6.2, 290), (5.2, 334), (4.4, 334.5)], 14)
    sphere(342, 8, 18, False)
    k.turned(conc, [(3.4, 348), (2.6, 380), (2.6, 380.4), (1.7, 381), (1.4, 410), (0.9, 411), (0.7, 440), (0.4, 441), (0.2, 468)], 10)
    for y in (384, 400, 416, 432):
        k.turned(red, [(1.9, y), (1.9, y + 5)], 8)
    # The hall at its foot: a wide glass drum under a shallow cone, its rim in rose.
    k.turned(dark, [(33, 1), (33, 9)], 36)
    k.turned(conc, [(35, 0), (35, 1.2), (32, 1.2)], 36)
    k.turned(rose, [(36.5, 8.6), (36.5, 10.6), (14, 17.5)], 36, angle=20)
    for i in range(18):
        t = TAU * i / 18
        k.pipe(conc, [(math.cos(t) * 34, 1, math.sin(t) * 34), (math.cos(t) * 34, 9, math.sin(t) * 34)], 0.5, 6)
    return k.node("oriental-pearl", 14, 0.5, 8)


# ------------------------------------------------------------------ the Bund

GRANITE = 0xCFC6B4


def windows(k, m, pane, F, s0, s1, y0, floors, bay=3.6, h=4.2, frame=(0.2, 0.18), deep=0.45):
    k.facade(m, pane, F, s0, s1, y0, y0 + floors * h, max(1, round((s1 - s0) / bay)), floors, frame, deep)
    return y0 + floors * h


def rusticated(k, m, F, s0, s1, y0, y1, step=1.0):
    for i in range(int((y1 - y0) / step)):
        k.box(m, (s1 - s0, step * 0.8, 0.24), ((s0 + s1) / 2, y0 + i * step + step * 0.1, 0.06), F)


def bund_dome():
    # The domed bank of 1923: a long front of granite, five floors, six great columns over the doors under a pediment's place, and the dome behind them. +x to the river.
    k = Kit()
    m, trim, pane, dark, tile = stone("bund_a", GRANITE), stone("bund_b", 0xDDD5C5), glass(0x46525A), mat("cn_shadow", 0x2B2622, 0.95), stone("bund_roof", 0x9C978B)
    x0, x1, z0, z1, top = -30, 30, -43, 43, 25.5
    for ax, az in SIDES:
        F = facing(ax * 30, az * 43, ax, az)
        h = 43 if ax else 30
        front = ax == 1
        spans = ((-h, -13.5), (13.5, h)) if front else ((-h, h),)
        for a, b in spans:
            k.facade(m, pane, F, a, b, 1.2, 6.6, max(2, round((b - a) / 4.6)), 1, (0.24, 0.12), 0.7)
            rusticated(k, m, F, a, b, 0, 1.2, 0.6)
            k.box(trim, (b - a, 0.6, 0.9), ((a + b) / 2, 6.6, 0.2), F)
            y = windows(k, m, pane, F, a, b, 7.2, 3, 4.0, 4.4, (0.27, 0.17))
            k.box(trim, (b - a, 0.7, 1.3), ((a + b) / 2, y, 0.4), F)
            windows(k, m, pane, F, a, b, y + 0.7, 1, 4.0, 3.6, (0.3, 0.2))
        k.cornice(trim, F, -h - 0.3, h + 0.3, [(0, top - 1.6), (0.7, top - 1.4), (1.3, top - 0.9), (1.3, top - 0.4), (0.4, top - 0.4), (0.4, top + 0.9), (-0.5, top + 0.9)], False)
    F = facing(30, 0, 1, 0)
    k.poly(m, F(-13.5, 0, -1.6), F(13.5, 0, -1.6), F(13.5, 22, -1.6), F(-13.5, 22, -1.6))
    for i in range(3):
        k.arch(trim, facing(30.3, (i - 1) * 7.4, 1, 0), -3.7, 3.7, 0, 8.4, 0, 1.9, 4.2, None, 1.4, 10, (0.4, 0.2), dark)
    k.box(trim, (27.6, 0.9, 2.6), (0, 8.2, 0), F)
    for i in range(6):
        k.column(trim, F, [-11.2, -9.4, -3.4, 3.4, 9.4, 11.2][i], -0.2, 9.1, 20.4, 0.75, 10)
    for i in range(5):
        k.box(pane, (2.6, 4.2, 0.2), ((i - 2) * 4.9 if i not in (0, 4) else (i - 2) * 3.2, 10, -1.5), F)
        k.box(pane, (2.6, 3.4, 0.2), ((i - 2) * 4.9 if i not in (0, 4) else (i - 2) * 3.2, 15.6, -1.5), F)
    k.box(trim, (27.6, 1.8, 2.8), (0, 20.4, 0), F)
    k.poly(tile, (x0, top + 0.4, z0), (x1, top + 0.4, z0), (x1, top + 0.4, z1), (x0, top + 0.4, z1))
    # The dome on its drum, a temple's front before it.
    cx = 13
    k.box(m, (22, 6.5, 24), (cx, top, 0))
    k.box(trim, (23, 0.7, 25), (cx, top + 6.4, 0))
    G = facing(cx + 11, 0, 1, 0)
    for i in range(6):
        k.column(trim, G, mix(-7, 7, i / 5), 0.9, top + 0.6, top + 6.4, 0.5, 8)
    k.poly(trim, G(-8.4, top + 7, 1.6), G(8.4, top + 7, 1.6), G(0, top + 10.6, 1.6))
    k.grid(tile, [[G(-8.4, top + 7, d), G(0, top + 10.6, d), G(8.4, top + 7, d)] for d in (1.6, -6)], angle=10)
    k.turned(m, [(9.6, top + 7), (9.6, top + 13.2), (10.3, top + 13.6), (10.3, top + 14.4), (9.2, top + 14.6)], 24, (cx, 0, 0))
    for i in range(16):
        t = TAU * i / 16
        k.box(pane, (1.5, 3.8, 0.2), (0, top + 8.4, 0.05), facing(cx + math.cos(t) * 9.55, math.sin(t) * 9.55, math.cos(t), math.sin(t)))
    k.turned(trim, [(9.2 * math.cos(i / 9 * math.pi / 2) + 0.02, top + 14.4 + 8.4 * math.sin(i / 9 * math.pi / 2)) for i in range(10)], 24, (cx, 0, 0), angle=60)
    for i in range(12):
        t = TAU * i / 12
        k.pipe(m, [(cx + math.cos(t) * 9.3 * math.cos(q), top + 14.4 + 8.5 * math.sin(q), math.sin(t) * 9.3 * math.cos(q)) for q in (0, 0.4, 0.8, 1.2, 1.45)], 0.24, 4)
    k.turned(trim, [(1.5, top + 22.4), (1.5, top + 25), (1.8, top + 25.2), (0.9, top + 26.6), (0.1, top + 28.6)], 10, (cx, 0, 0))
    return k.node("bund-dome", 6.0, 0.45, 10)


def customs_house():
    # 1927: a granite block of eight floors with four Doric columns at its door, a square clock tower on it stepped like a chimney, 90 m to its flagstaff's tip.
    k = Kit()
    m, trim, pane, dark = stone("customs", 0xC4BAA6), stone("customs2", 0xD6CDBB), glass(0x424E55), mat("cn_shadow", 0x2B2622, 0.95)
    x0, x1, h = -46, 12, 18.5
    for ax, az in SIDES:
        F = facing((x0 + x1) / 2 + ax * (x1 - x0) / 2, az * h, ax, az)
        b = h if ax else (x1 - x0) / 2
        rusticated(k, m, F, -b, b, 0, 8, 1.0)
        y = windows(k, m, pane, F, -b, b, 0.6, 2, 4.6, 4.0, (0.3, 0.2), 0.7) + 0.6
        k.box(trim, (2 * b + 0.8, 0.7, 1.4), (0, y - 0.6, 0.3), F)
        n = max(2, round(2 * b / 5.0))
        k.facade(m, pane, F, -b, b, y + 0.1, y + 19.6, n, 1, (0.34, 0.03), 0.9)
        for i in range(n):
            for j in range(1, 5):
                k.box(m, (1.7, 0.9, 0.3), (mix(-b, b, (i + 0.5) / n), y + 0.1 + j * 3.9 - 0.45, -0.55), F)
        y += 19.6
        k.box(trim, (2 * b + 1.2, 0.8, 1.8), (0, y, 0.4), F)
        windows(k, m, pane, F, -b, b, y + 0.8, 2, 3.9, 3.7, (0.3, 0.2), 0.4)
        k.box(trim, (2 * b + 0.8, 0.8, 1.2), (0, y + 8.2, 0.2), F)
    top = 37
    k.poly(m, (x0, top, -h), (x1, top, -h), (x1, top, h), (x0, top, h))
    F = facing(x1, 0, 1, 0)
    k.poly(dark, F(-6, 0, 0.35), F(6, 0, 0.35), F(6, 8.4, 0.35), F(-6, 8.4, 0.35))
    for s in (-5.6, -2, 2, 5.6):
        k.column(trim, F, s, 1.6, 0, 8.4, 0.8, 10)
    k.box(trim, (14, 1.6, 3.6), (0, 8.4, 1.0), F)
    # The tower.
    X = 2
    for s in (-1, 1):
        for x in (6.6, -20):
            solid(k, m, x - 4.6, x + 4.6, s * 13.6 - 4.6, s * 13.6 + 4.6, top, top + 5)
            for ax, az in SIDES:
                G = facing(x + ax * 4.6, s * 13.6 + az * 4.6, ax, az)
                k.box(dark, (2.0, 3.0, 0.2), (0, top + 0.9, 0.06), G)
                k.box(trim, (10, 0.7, 0.8), (0, top + 4.6, 0.1), G)
            k.turned(trim, [(4.6, top + 5.2), (4.0, top + 6.0), (2.4, top + 6.7), (0.1, top + 7)], 16, (x, 0, s * 13.6), angle=60)
    for a, y0, y1 in ((7.4, top, 42), (6.2, 42, 54), (5.6, 54, 66), (4.2, 66, 70.5), (3.0, 70.5, 75)):
        solid(k, m, X - a, X + a, -a, a, y0, y1)
        for ax, az in SIDES:
            G = facing(X + ax * a, az * a, ax, az)
            for s in (-0.94, 0.94):
                k.box(trim, (a * 0.2, y1 - y0, 0.5), (s * a, y0, 0.15), G)
            k.box(trim, (2 * a + 0.8, 0.7, 0.9), (0, y1 - 0.5, 0.1), G)
            if y0 in (42, 66, 70.5):
                for s in (-0.42, 0, 0.42):
                    k.box(pane, (a * 0.2, (y1 - y0) * 0.6, 0.2), (s * a, y0 + (y1 - y0) * 0.18, 0.06), G)
            if y0 == 54:
                # The clock: 5.4 m of white face.
                D = [(math.cos(TAU * i / 24), math.sin(TAU * i / 24)) for i in range(24)]
                k.poly(stone("clock", 0xF1EFE6, 0.5), *[G(c * 3.3, 59.8 + s * 3.3, 0.45) for c, s in D])
                k.grid(trim, [[G(c * q, 59.8 + s * q, d) for c, s in D] for q, d in ((4.0, 0), (4.0, 0.6), (3.3, 0.6), (3.3, 0.4))], True, 20)
                black = mat("cn_black", 0x17181A, 0.6)
                for i in range(12):
                    t = TAU * i / 12
                    k.pipe(black, [G(math.cos(t) * 2.5, 59.8 + math.sin(t) * 2.5, 0.5), G(math.cos(t) * 3.05, 59.8 + math.sin(t) * 3.05, 0.5)], 0.09, 4)
                for t, r in ((1.9, 2.1), (0.5, 1.5)):
                    k.pipe(black, [G(0, 59.8, 0.55), G(math.cos(t) * r, 59.8 + math.sin(t) * r, 0.55)], 0.12, 4)
    k.box(trim, (5, 3, 5), (X, 75, 0), None, 0.3)
    k.pipe(metal("pole", 0xCFCFCB), [(X, 78, 0), (X, 90, 0)], 0.16, 5, 0.06)
    k.box(mat("cn_flag", 0xC8261E, 0.8), (3.2, 2.1, 0.06), (X + 1.7, 87.4, 0))
    return k.node("bund-customs-house", 6.0, 0.45, 10)


def peace_hotel():
    # 1929: a granite wedge ten floors high, its narrow end to the river under a steep pyramid of green copper.
    k = Kit()
    m, trim, pane, green = stone("peace", 0xC9BDA7), stone("peace2", 0xD9CFBB), glass(0x424E55), mat("cn_copper", 0x4F8F7C, 0.6, 0.1)
    plan = [(66, 9), (70, 15), (67, 33), (63, 37), (-70, 37), (-70, -38)]
    c = (10, 15)
    for i, p in enumerate(plan):
        F, h = wall(p, plan[(i + 1) % len(plan)], c)
        y = windows(k, trim, pane, F, -h, h, 0, 2, 4.8, 4.6, (0.24, 0.16), 0.7)
        k.box(trim, (2 * h, 0.7, 1.0), (0, y, 0.2), F)
        k.facade(m, pane, F, -h, h, y + 0.6, y + 29, max(1, round(2 * h / 3.7)), 7, (0.3, 0.2), 0.4)
        n = max(1, round(2 * h / 7.4))
        for j in range(n + 1):
            k.box(m, (0.9, 29, 0.6), (mix(-h, h, j / n), y + 0.6, 0.2), F)
        k.cornice(trim, F, -h, h, [(0, 38), (0.7, 38.2), (0.7, 39.4), (0.2, 39.4), (0.2, 40.6), (-0.5, 40.6)], False)
    k.poly(m, *[(x, 39.6, z) for x, z in plan])
    # The end tower: two set-backs, and the pyramid.
    for a, y0, y1 in ((11.5, 39.6, 47.5), (10.2, 47.5, 53)):
        for ax, az in SIDES:
            G = facing(54.5 + ax * a, 24 + az * a, ax, az)
            k.facade(m, pane, G, -a, a, y0, y1, 5, 2 if a > 11 else 1, (0.3, 0.2), 0.4)
            k.box(trim, (2 * a + 0.8, 0.7, 1.0), (0, y1 - 0.3, 0.1), G)
            for s in (-1, 1):
                k.box(trim, (1.4, y1 - y0 + 1.6, 1.0), (s * (a - 0.6), y0, 0.1), G)
    k.grid(green, [[(54.5 + sx * r, y, 24 + sz * r) for sx, sz in ((1, 1), (-1, 1), (-1, -1), (1, -1))] for r, y in ((10.4, 53.2), (9.2, 54.4), (1.2, 73), (1.2, 75))], True, 10)
    for i in range(1, 9):
        q = 9.2 - i * 0.95
        for ax, az in SIDES:
            k.box(green, (2 * q, 0.16, 0.2), (0, 54.4 + (9.2 - q) / 8 * 18.6, 0.05), facing(54.5 + ax * q, 24 + az * q, ax, az))
    k.turned(green, [(1.5, 74.6), (1.7, 75.4), (0.7, 76.2), (0.1, 79)], 8, (54.5, 0, 24))
    return k.node("bund-green-pyramid", 6.0, 0.45, 10)


# ------------------------------------------------------------------ the old town and the west

def timber():
    return mat("cn_red", 0x8F2A20, 0.7), mat("cn_plaster", 0xEDE7DA, 0.9), mat("cn_dark", 0x2A1D17, 0.9), mat("cn_tile", 0x43474A, 0.6, 0.1), mat("cn_gold", 0xD2A23C, 0.35, 0.7), mat("cn_stone", 0xB4B0A6, 0.95)


def flying(k, tile, at, a, b, y, reach, high):
    """The eaves' corners of the south: a horn curling up at each."""
    for sx in (-1, 1):
        for sz in (-1, 1):
            k.pipe(tile, [(at[0] + sx * (a - reach * q), y + h, at[1] + sz * (b - reach * q)) for q, h in ((0.9, 0.1), (0.4, high * 0.22), (0.0, high * 0.62), (-0.28, high * 1.15))], [0.24, 0.22, 0.16, 0.05], 5)


def pavilion(k, a, b, floors, at=(0, 0), y=0.6, nx=5, nz=5, step=0.86, tile=None, top=True, h=4.4):
    """Storeys of red timber, each under a tiled skirt with flying corners, the last under a hip and gable."""
    red, white, dark, grey, gold, stone_ = timber()
    tile = tile or grey
    k.box(stone_, (2 * a + 3, y, 2 * b + 3), (at[0], 0, at[1]))
    for i in range(floors):
        q = 1 - i * (1 - step)
        p, r = a * q, b * q
        hall(k, red, white, dark, p, r, y, y + h, nx, nz, at, 0.24, (), red)
        last = i == floors - 1
        e = 2.6
        if last and top:
            skirt(k, tile, red, p + e, r + e, p * 0.55, r * 0.82, y + h, y + h + 3.2, at, 1.6, 0.9, 5, 1.7, 0.34)
            gabled(k, tile, white, red, p * 0.55, r * 0.82, y + h + 3.2, p * 0.62, at, 0.9, 4, 0.8, gold)
        else:
            skirt(k, tile, red, p + e, r + e, p * step, r * step, y + h, y + h + 1.9, at, 1.4, 0.9, 4, 1.7, 0.34)
        flying(k, tile, at, p + e, r + e, y + h + 1.2, 2.6, 2.2)
        y += h + 1.6
    return y


def yu_bazaar():
    # The bazaar's tall pavilion by the Yu Garden: five storeys of red timber and black tiles, every corner curling up, lanterns along its eaves.
    k = Kit()
    pavilion(k, 11, 13, 5, nx=5, nz=6, step=0.9, h=4.0)
    paper = mat("cn_lantern", 0xD8301F, 0.6, 0, 0xD8301F, 0.35)
    for lev, q in ((4.2, 1.0), (9.8, 0.9)):
        for ax, az in SIDES:
            half, far = (13 * q, 11 * q + 2) if ax else (11 * q, 13 * q + 2)
            F = facing(ax * far, az * far, ax, az)
            for i in range(6):
                s = mix(-half * 0.9, half * 0.9, i / 5)
                p = F(s, lev - 1.0, 0)
                k.turned(paper, [(0.1, -0.45), (0.42, -0.2), (0.42, 0.2), (0.1, 0.45)], 8, p)
    return k.node("yu-garden-bazaar", 5.0, 0.42, 10)


def jingan_temple():
    # Halls with roofs of gold round a court, and a gilded pagoda in the corner: red-brown timber on a wall of granite, shops in it.
    k = Kit()
    red, white, dark, _, gold, stone_ = timber()
    tile, wood, wall_ = mat("cn_goldtile", 0xD9A531, 0.35, 0.5), mat("cn_teak", 0x7E3F24, 0.75), stone("jingan_wall", 0xC9B48E)
    # (Heading 249: +x is the front, to the south-west; the hall stands across it.)
    for ax, az in SIDES:
        F = facing(ax * 34, az * 24, ax, az)
        h = 24 if ax else 34
        k.facade(wall_, dark, F, -h, h, 0, 7.4, round(h / 2.4), 1, (0.16, 0.14), 0.6)
        k.box(stone_, (2 * h + 1, 0.7, 1.0), (0, 7.4, 0), F)
    k.poly(stone_, (-34, 7.6, -24), (34, 7.6, -24), (34, 7.6, 24), (-34, 7.6, 24))
    def big(x, z, a, b, y, h, two):
        k.box(stone_, (2 * a + 4, 1, 2 * b + 4), (x, y - 1, z))
        hall(k, wood, wood, dark, a, b, y, y + h, 4, 6, (x, z), 0.34, (), wood)
        if two:
            skirt(k, tile, wood, a + 3, b + 3, a - 1.2, b - 1.2, y + h, y + h + 2.2, (x, z), 1.1, 0.9, 4, 1.6, 0.36)
            y += h + 2
            hall(k, wood, wood, dark, a - 1.4, b - 1.4, y, y + 2.6, 4, 6, (x, z), 0.3, (), wood)
            h, a, b = 2.6, a - 1.2, b - 1.2
        skirt(k, tile, wood, a + 3.2, b + 3.2, a * 0.6, b * 0.84, y + h, y + h + 3.8, (x, z), 1.4, 0.9, 5, 1.6, 0.4)
        gabled(k, tile, white, wood, a * 0.6, b * 0.84, y + h + 3.8, a * 0.62, (x, z), 0.9, 4, 0.9, gold)
    big(-14, 0, 9, 14, 8.8, 6.4, True)
    big(23, 0, 6, 9, 8.6, 5.2, False)
    # The pagoda: gold on gold, seven little roofs and a tall finial.
    y = 8
    for i in range(7):
        a = 4.2 - i * 0.34
        hall(k, wood, wood, dark, a, a, y, y + 3.0, 3, 3, (24, 17), 0.2, (), wood)
        skirt(k, tile, wood, a + 1.9, a + 1.9, a - 0.6, a - 0.6, y + 3.0, y + 4.3, (24, 17), 0.8, 0.7, 3, 1.6, 0.26)
        y += 4.0
    k.grid(tile, [[(24 + sx * r, q, 17 + sz * r) for sx, sz in ((1, 1), (-1, 1), (-1, -1), (1, -1))] for r, q in ((2.4, y), (1.0, y + 2), (0.4, y + 3.4))], True, 20)
    k.turned(gold, [(0.5, y + 3), (1.0, y + 4), (0.4, y + 5), (0.7, y + 6), (0.3, y + 7), (0.5, y + 8), (0.05, y + 12)], 10, (24, 0, 17))
    return k.node("jingan-temple", 5.0, 0.42, 10)


def longhua():
    # 977: seven storeys, eight-sided, brick in ochre with a gallery and a turned-up tile roof at each; 40 m.
    k = Kit()
    red, white, dark, tile, gold, stone_ = timber()
    ochre = stone("longhua", 0xD4B06A)
    k.turned(stone_, [(10, 0), (10, 0.9), (0.1, 0.9)], 8, turn=TAU / 16)
    y = 0.9
    for i in range(7):
        r, h = 5.6 - i * 0.42, 3.4 - i * 0.12
        k.turned(ochre, [(r, y), (r, y + h)], 8, turn=TAU / 16, angle=10)
        for j in range(8):
            t = TAU * j / 8
            F = facing(math.cos(t) * r * 0.925, math.sin(t) * r * 0.925, math.cos(t), math.sin(t))
            if (i + j) % 2 == 0:
                k.box(dark, (r * 0.26, h * 0.62, 0.12), (0, y + 0.1, 0.02), F)
            k.box(red, (r * 0.77, 0.2, 0.2), (0, y + h - 0.4, 0.05), F)
            G = facing(math.cos(t) * (r + 1.1), math.sin(t) * (r + 1.1), math.cos(t), math.sin(t))
            for q in (0.45, 0.95):
                k.box(red, ((r + 1.1) * 0.8, 0.1, 0.1), (0, y + q, 0), G)
            u = t + TAU / 16
            R = (r + 1.2) * 1.06
            k.pipe(red, [(math.cos(u) * R, y, math.sin(u) * R), (math.cos(u) * R, y + h, math.sin(u) * R)], 0.13, 5)
        def ring(q, z, lift):
            return [(math.cos(TAU * s / 32 + TAU / 16) * q * (1 if s % 4 == 0 else 0.945), z + (lift if s % 4 == 0 else 0), math.sin(TAU * s / 32 + TAU / 16) * q * (1 if s % 4 == 0 else 0.945)) for s in range(32)]
        k.grid(tile, [ring(r + 3.1, y + h - 0.1, 1.0), ring(r + 1.6, y + h + 0.5, 0.2), ring(r - 0.4, y + h + 1.6, 0)], True, 30)
        k.grid(red, [ring(r + 3.0, y + h - 0.2, 1.0), ring(r, y + h - 0.2, 0)], True, 30)
        k.turned(stone_, [(r + 1.4, y + h + 1.3), (r + 1.4, y + h + 1.5), (0.1, y + h + 1.5)], 8, turn=TAU / 16) if i < 6 else None
        y += h + 1.5
    k.turned(tile, [(3.6, y - 0.2), (1.4, y + 1.6), (0.5, y + 3.0)], 8, turn=TAU / 16)
    k.pipe(tile, [(0, y + 2.4, 0), (0, y + 9, 0)], 0.16, 5, 0.06)
    for i in range(6):
        k.turned(tile, [(0.3, y + 3.4 + i * 0.7), (0.85 - i * 0.06, y + 3.6 + i * 0.7), (0.3, y + 3.8 + i * 0.7)], 10)
    return k.node("longhua-pagoda", 4.0, 0.42, 12)


def xujiahui():
    # St Ignatius, 1910: red brick and pale stone, a rose window between two square towers with slate spires, 56 m. Front to +x ( east ).
    k = Kit()
    m, trim, slate, pane, dark = stone("xjh_brick", 0x9C4F3A), stone("xjh_stone", 0xCFC7B8), mat("cn_slate", 0x4B5259, 0.7), glass(0x39434A), mat("cn_shadow", 0x2B2622, 0.95)
    # Nave, aisles and transept.
    solid(k, m, -30, 34, -6.5, 6.5, 0, 17)
    k.grid(slate, [[(x, 16.8, -7.4), (x, 26, 0), (x, 16.8, 7.4)] for x in (34, -31)], angle=10)
    solid(k, m, -24, 34, -12.5, 12.5, 0, 9, slate)
    for s in (-1, 1):
        k.grid(slate, [[(x, 9, s * 13.2), (x, 13, s * 6.4)] for x in (34, -24)], angle=10)
        F = facing(5, s * 12.5, 0, s)
        niches(k, m, pane, F, -29, 29, 0.6, 8.6, 10, 0.4, 0.5, 0.16)
        G = facing(2, s * 6.5, 0, s)
        niches(k, m, pane, G, -30, 30, 12.6, 16.8, 11, 0.36, 0.3, 0.1)
        for i in range(11):
            k.box(trim, (0.9, 9.4, 1.8), (mix(-29, 29, i / 10), 0, 0.5), F, 0.8)
        # The transept's arm.
        solid(k, m, -14, -1, s * 12 if s > 0 else -24, 24 if s > 0 else -12, 0, 16)
        k.grid(slate, [[(-14.6, 15.8, z), (-7.5, 24, z), (-0.4, 15.8, z)] for z in (0, s * 24.4)], angle=10)
        H = facing(-7.5, s * 24, 0, s)
        k.poly(m, H(-6.5, 16), H(6.5, 16), H(0, 23.6))
        niches(k, m, pane, facing(-7.5, s * 24.2, 0, s), -5, 5, 1, 13, 3, 0.55, 0.5, 0.1)
    k.turned(m, [(6.6, 0), (6.6, 15)], 10, (-30, 0, 0), a0=math.pi / 2, a1=3 * math.pi / 2)
    k.turned(slate, [(7.2, 14.8), (0.1, 22)], 10, (-30, 0, 0), a0=math.pi / 2, a1=3 * math.pi / 2)
    # The west front.
    F = facing(38, 0, 1, 0)
    k.box(m, (12.6, 24, 5), (0, 0, -2.6), F)
    k.poly(trim, F(-6.4, 24, 0), F(6.4, 24, 0), F(0, 31, 0))
    k.grid(slate, [[F(-6.6, 24, d), F(0, 31.2, d), F(6.6, 24, d)] for d in (0.2, -8)], angle=10)
    for s, w, h in ((0, 2.0, 5.0),):
        k.poly(dark, *[F(s + a, b, 0.12) for a, b in ((-w, 0), (w, 0), (w, h), (0, h + 2.6), (-w, h))])
    D = [(math.cos(TAU * i / 24), math.sin(TAU * i / 24)) for i in range(24)]
    k.poly(pane, *[F(c * 3.1, 15 + q * 3.1, 0.1) for c, q in D])
    k.grid(trim, [[F(c * r, 15 + q * r, d) for c, q in D] for r, d in ((3.9, 0), (3.9, 0.4), (3.1, 0.4), (3.1, 0.05))], True, 20)
    for i in range(8):
        t = TAU * i / 8
        k.pipe(trim, [F(0, 15, 0.2), F(math.cos(t) * 3.1, 15 + math.sin(t) * 3.1, 0.2)], 0.12, 4)
    for s in (-1, 1):
        x, z, a = 36.5, s * 10.2, 4.0
        solid(k, m, x - a, x + a, z - a, z + a, 0, 31)
        for ax, az in SIDES:
            G = facing(x + ax * a, z + az * a, ax, az)
            for y0, y1, n, f in ((1, 8, 1, 0.44), (10, 17, 2, 0.42), (19, 29.5, 2, 0.5)):
                niches(k, m, dark if y0 > 18 else pane, facing(x + ax * (a + 0.06), z + az * (a + 0.06), ax, az), -a + 0.7, a - 0.7, y0, y1, n, f, 0.4, 0.06)
            for y in (9, 18, 30.4):
                k.box(trim, (2 * a + 0.8, 0.6, 0.7), (0, y, 0.1), G)
            for q in (-1, 1):
                k.box(trim, (0.9, 31, 0.7), (q * (a - 0.4), 0, 0.15), G)
            k.poly(m, G(-a * 0.8, 31), G(a * 0.8, 31), G(0, 36.5, -0.6))
        k.grid(slate, [[(x + math.cos(TAU * (i + 0.5) / 8) * r, y, z + math.sin(TAU * (i + 0.5) / 8) * r) for i in range(8)] for r, y in ((4.4, 31), (3.6, 33), (0.1, 55))], True, 15)
        for sx in (-1, 1):
            for sz in (-1, 1):
                k.box(trim, (1.1, 3, 1.1), (x + sx * 3.5, 31, z + sz * 3.5))
                k.box(slate, (1.1, 3, 1.1), (x + sx * 3.5, 34, z + sz * 3.5), None, 0.02)
        k.pipe(trim, [(x, 54, z), (x, 57.5, z)], 0.1, 4)
        k.box(trim, (0.12, 0.14, 1.4), (x, 56.3, z))
    return k.node("xujiahui-cathedral", 5.0, 0.42, 10)


def museum():
    # 1996: a round upper storey like a bronze cauldron's lid with four arched handles, on a stepped square base of pink-brown stone. Front to +x.
    k = Kit()
    m, trim, pane, dark = stone("sm_stone", 0xC2A88C), stone("sm_pale", 0xD3BEA4), glass(0x3E474C), stone("sm_line", 0x9E846A)
    solid(k, m, -42, 42, -41, 41, 0, 5, trim)
    for i in range(3):
        a = 36 - i * 3.4
        for ax, az in SIDES:
            F = facing(ax * a, az * a, ax, az)
            k.grid(m, [[F(-a, 5 + i * 4), F(a, 5 + i * 4)], [F(-a * 1.06, 9 + i * 4, a * 0.05), F(a * 1.06, 9 + i * 4, a * 0.05)]])
            k.box(pane, (a * 1.5, 1.6, 0.3), (0, 5.8 + i * 4, 0.5), F)
        k.poly(trim, *[(sx * a * 1.055, 9 + i * 4, sz * a * 1.055) for sx, sz in ((1, 1), (-1, 1), (-1, -1), (1, -1))])
    k.turned(m, [(30, 16.6), (36.5, 20), (38.5, 24.4), (38.5, 27.4), (36.4, 27.4), (36.4, 25)], 56, angle=20)
    for y, r in ((21, 37.1), (22.6, 37.9), (24.2, 38.6), (25.8, 38.7)):
        k.turned(dark, [(r, y), (r + 0.14, y + 0.1), (r + 0.14, y + 0.6), (r, y + 0.7)], 56)
    k.turned(trim, [(36.4, 25), (14, 26.4)], 56)
    k.turned(pane, [(14, 26.4), (14, 28), (10, 30.4), (4, 31.8), (0.1, 32.2)], 28, angle=50)
    for ax, az in SIDES:
        F = facing(ax * 36.5, az * 36.5, ax, az)
        out = [(-11, 25), (-10.4, 31), (-7.4, 34.6), (0, 36), (7.4, 34.6), (10.4, 31), (11, 25)]
        inn = [(-7.6, 25), (-7.2, 29.6), (-5, 32), (0, 32.9), (5, 32), (7.2, 29.6), (7.6, 25)]
        for d in (2.2, -2.2):
            k.grid(m, [[F(s, y, d) for s, y in out], [F(s, y, d) for s, y in inn]])
        for line in (out, inn):
            k.grid(trim, [[F(s, y, d) for s, y in line] for d in (2.2, -2.2)], angle=20)
    F = facing(42, 0, 1, 0)
    k.box(pane, (16, 4.2, 0.4), (0, 0, 0.1), F)
    k.box(trim, (22, 0.9, 6), (0, 5, 2), F)
    for s in (-9.5, -4, 4, 9.5):
        k.box(trim, (1.4, 5, 1.4), (s, 0, 4), F)
    return k.node("shanghai-museum", 8.0, 0.45, 10)


def tomorrow_square():
    # 285 m: a square shaft that turns through 45 degrees half way up, four blades leaning in at the top round a ball.
    k = Kit()
    skin, frame, pale = glass(0x6F8792), metal("tomorrow_frame", 0xB7BFC0, 0.4, 0.4), metal("tomorrow_pale", 0xD5D9D8, 0.4, 0.4)
    leaf = metal("tomorrow_leaf", 0xD6D3C2, 0.45, 0.25)
    cx, cz, a = 6, 22, 19.5
    sq = lambda q, t: [(cx + math.cos(t + TAU * i / 4) * q * math.sqrt(2), cz + math.sin(t + TAU * i / 4) * q * math.sqrt(2)) for i in range(4)]  # noqa: E731
    for y0, y1, t in ((0, 152, TAU / 8), (164, 238, 0)):
        block(k, frame, skin, sq(a, t), y0, y1, 3.3, 7.4, (0.12, 0.1), 0.35, None, 0)
        for x, z in sq(a, t):
            k.pipe(pale, [(x, y0, z), (x, y1, z)], 0.9, 6)
    # Where it turns: each corner of the upper one stands out over a side of the lower.
    lo, up = sq(a, TAU / 8), sq(a, 0)
    for i in range(4):
        x0, z0 = lo[i]
        x1, z1 = lo[(i - 1) % 4]
        u = up[i]
        k.poly(skin, (x0, 152, z0), (x1, 152, z1), (u[0], 164, u[1]))
        v = up[(i + 1) % 4]
        k.poly(skin, (x0, 152, z0), (u[0], 164, u[1]), (v[0], 164, v[1]))
    for i in range(4):
        p, q = up[i], up[(i + 1) % 4]
        # A leaf: a flat side leaning in to the point, and a slot up its middle that narrows as it goes.
        m = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)
        for e in (p, q):
            foot, tip = (mix(m[0], e[0], 0.34), 238, mix(m[1], e[1], 0.34)), (mix(cx, e[0], 0.05), 285, mix(cz, e[1], 0.05))
            k.poly(leaf, foot, (e[0], 238, e[1]), tip)
            k.poly(leaf, tip, (e[0], 238, e[1]), foot)
            for j in range(1, 9):
                w = j / 9
                k.pipe(frame, [tuple(mix(foot[n], tip[n], w) for n in range(3)), tuple(mix((e[0], 238, e[1])[n], tip[n], w) for n in range(3))], 0.16, 4)
            k.pipe(pale, [foot, tip], 0.5, 5, 0.3)
        k.pipe(pale, [(p[0], 238, p[1]), (mix(cx, p[0], 0.05), 285, mix(cz, p[1], 0.05))], 0.7, 5, 0.3)
    k.poly(frame, *[(x, 238, z) for x, z in up])
    k.ball(frame, 4.4, (cx, 243, cz), (1, 1, 1), 16, 10)
    base = stone("tomorrow_base", 0xB7AFA2, 0.8)
    block(k, base, glass(0x55636A), [(-39, -24), (30, 4), (38, 38), (37, 53), (-5, 55), (-39, 50)], 0, 21, 5, 5, (0.14, 0.2), 0.5)
    return k.node("tomorrow-square", 12, 0.5, 8)


def great_world():
    # 1928: a cream corner with columns on every floor, and over it a wedding cake of round tiers to a little belvedere, 55 m. The corner's at +x.
    k = Kit()
    m, trim, pane, tile = stone("gw_cream", 0xE6CF9A), stone("gw_white", 0xF0DFB6), glass(0x4C565A), stone("gw_roof", 0xB9A98A)
    # (Two arms going back from the corner, 57 degrees either way: the one along the avenue's the shorter.)
    for s in (-1, 1):
        d, long = (-0.545, s * 0.838), 52 if s > 0 else 84
        p = (d[1] * -s, d[0] * s)
        c = lambda t, q: (d[0] * t + p[0] * q, d[1] * t + p[1] * q)  # noqa: E731
        plan = [c(4, -9), c(long, -9), c(long, 9), c(4, 9)]
        mid = (sum(x for x, _ in plan) / 4, sum(z for _, z in plan) / 4)
        for i in range(4):
            F, h = wall(plan[i], plan[(i + 1) % 4], mid)
            k.facade(m, pane, F, -h, h, 0, 15.6, max(2, round(h / 2.2)), 4, (0.16, 0.16), 0.9)
            for y in (4, 8, 12, 15.6):
                k.box(trim, (2 * h, 0.4, 0.8), (0, y - 0.3, 0.15), F)
            k.cornice(trim, F, -h, h, [(0, 15.8), (0.8, 16), (0.8, 16.6), (0, 16.6), (0, 17.8), (-0.4, 17.8)], False)
        k.poly(tile, *[(x, 16.4, z) for x, z in plan])
    y = 0
    for r, h, n in ((10, 17.0, 12), (6.4, 6.4, 8), (5.4, 5.6, 8), (4.5, 5.0, 8), (3.6, 4.6, 8), (2.8, 3.8, 6), (2.1, 3.0, 6)):
        k.turned(pane if r < 10 else m, [(r * 0.5 if r < 10 else r * 0.96, y), (r * 0.5 if r < 10 else r * 0.96, y + h)], 24)
        for i in range(12 if r == 10 else 0):
            t = TAU * i / 12
            G = facing(math.cos(t) * 9.4, math.sin(t) * 9.4, math.cos(t), math.sin(t))
            k.facade(m, pane, G, -2.5, 2.5, 0.4, 15.6, 2, 4, (0.16, 0.16), 0.5)
            for j in (4.2, 8.0, 11.8):
                k.box(trim, (5.2, 0.4, 0.8), (0, j, 0.1), G)
        for i in range(n):
            t = TAU * i / n + 0.13
            k.column(trim, facing(math.cos(t) * r * 0.93, math.sin(t) * r * 0.93, math.cos(t), math.sin(t)), 0, 0, y + (0.6 if r < 10 else 0), y + h - 0.5, 0.42 if r > 5 else 0.3, 8)
        k.turned(trim, [(r * 0.74, y + h - 0.6), (r + 0.2, y + h - 0.5), (r + 0.35, y + h), (r + 0.1, y + h + 0.1), (r + 0.1, y + h + 0.9), (r - 0.2, y + h + 0.9), (r - 0.2, y + h + 0.1), (0.1, y + h + 0.1)], 24, angle=20)
        y += h
    k.turned(m, [(2.0 * math.cos(i / 6 * math.pi / 2) + 0.02, y + 0.3 + 2.0 * math.sin(i / 6 * math.pi / 2)) for i in range(7)], 14, angle=60)
    k.pipe(trim, [(0, y + 2.2, 0), (0, y + 9, 0)], 0.16, 5, 0.04)
    return k.node("great-world", 5.0, 0.45, 12)


def exhibition_centre():
    # 1955: a Russian palace: a tall gilded spire with a star on a tower of arcaded tiers, wings with columns either side of a wide court. Front to +x.
    k = Kit()
    m, trim, pane, gold, tile = stone("ec_cream", 0xE4D8BC), stone("ec_white", 0xF2ECDD), glass(0x4C565A), mat("cn_gold", 0xD2A23C, 0.35, 0.7), stone("ec_roof", 0xA99C84)

    def wing(x0, x1, z0, z1, top, n=4.4):
        for ax, az in SIDES:
            F = facing((x0 + x1) / 2 + ax * (x1 - x0) / 2, (z0 + z1) / 2 + az * (z1 - z0) / 2, ax, az)
            h = (z1 - z0) / 2 if ax else (x1 - x0) / 2
            q = max(1, round(2 * h / n))
            k.facade(m, pane, F, -h, h, 0.8, top - 1.6, q, 2 if top > 12 else 1, (0.24, 0.14), 0.7)
            for i in range(q + 1):
                k.box(trim, (0.9, top - 1.6, 0.6), (mix(-h, h, i / q), 0, 0.15), F)
            k.cornice(trim, F, -h, h, [(0, top - 1.7), (0.9, top - 1.4), (0.9, top - 0.6), (0.1, top - 0.6), (0.1, top + 0.9), (-0.5, top + 0.9)], False)
        k.poly(tile, (x0, top, z0), (x1, top, z0), (x1, top, z1), (x0, top, z1))

    wing(-60, -8, -28, 28, 18)
    wing(-8, 14, -52, 52, 15)
    for s in (-1, 1):
        wing(14, 62, s * 44 - 7, s * 44 + 7, 12)
        wing(-66, -8, s * 80 - 28, s * 80 + 28, 13)
    F = facing(14, 0, 1, 0)
    k.box(m, (34, 22, 12), (0, 0, 0), F)
    for i in range(6):
        k.column(trim, F, mix(-14, 14, i / 5), 7.2, 0, 15, 1.0, 12)
    k.box(trim, (34, 2.4, 9), (0, 15, 4), F)
    for i in range(5):
        k.arch(trim, facing(20.2, (i - 2) * 5.6, 1, 0), -2.8, 2.8, 0, 14, 0, 1.8, 9, None, 0.8, 8, None, pane)
    # The tower: square tiers, each with an arcade and a small spire at its corners, then the great spire.
    x, y = 8, 22
    for a, h, n in ((13, 11, 5), (9.2, 11, 3), (6.2, 10, 3), (3.8, 8, 1)):
        for ax, az in SIDES:
            G = facing(x + ax * a, az * a, ax, az)
            w = 2 * a / n
            for i in range(n):
                s = -a + (i + 0.5) * w
                k.arch(m, G, s - w / 2, s + w / 2, y, y + h, s, w * 0.3, y + h * 0.58, None, 0.9, 6, None, pane)
            k.box(trim, (2 * a + 1.4, 0.8, 1.6), (0, y + h - 0.4, 0.1), G)
        k.poly(tile, *[(x + sx * a, y + h, sz * a) for sx, sz in ((1, 1), (-1, 1), (-1, -1), (1, -1))])
        for sx in (-1, 1):
            for sz in (-1, 1):
                k.turned(trim, [(0.9, y + h), (0.9, y + h + 2.4), (1.2, y + h + 2.6), (0.1, y + h + 6)], 6, (x + sx * (a - 0.9), 0, sz * (a - 0.9)))
        y += h
    k.turned(gold, [(3.3, y), (3.3, y + 1.4), (2.2, y + 2.4), (0.25, 104)], 8, (x, 0, 0), turn=TAU / 16, angle=10)
    star = [(math.cos(TAU * i / 10 + TAU / 4) * (2.4 if i % 2 == 0 else 1.0), math.sin(TAU * i / 10 + TAU / 4) * (2.4 if i % 2 == 0 else 1.0)) for i in range(10)]
    red = mat("cn_star", 0xC2281E, 0.4, 0.2)
    for d in (-0.5, 0.5):
        for i in range(10):
            a, b = star[i], star[(i + 1) % 10]
            k.poly(red, (x + d, 106.5, 0), (x, 106.5 + a[1], a[0]), (x, 106.5 + b[1], b[0]))
    return k.node("exhibition-centre", 6.0, 0.45, 8)


NAMES = {"bund_dome": "bund-dome", "customs_house": "bund-customs-house", "peace_hotel": "bund-green-pyramid", "yu_bazaar": "yu-garden-bazaar", "longhua": "longhua-pagoda", "xujiahui": "xujiahui-cathedral", "museum": "shanghai-museum"}
BUILD = {NAMES.get(f.__name__, f.__name__.replace("_", "-")): f for f in (shanghai_tower, swfc, jin_mao, oriental_pearl, bund_dome, customs_house, peace_hotel, yu_bazaar, jingan_temple, longhua, xujiahui, museum, tomorrow_square, great_world, exhibition_centre)}

if __name__ == "__main__":
    out, *ids = sys.argv[1:]
    for i in ids or BUILD:
        reset()
        import lib
        lib._mats.clear()
        export(os.path.join(out, i + ".glb"), [BUILD[i]()])
        print("made", i, flush=True)

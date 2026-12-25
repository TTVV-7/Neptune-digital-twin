"""Vancouver's best-known buildings for City Drive, one file each, which stand wherever a place is built
round them from the open map (src/drive-app/city/icon-places.js says where, and which mapped
buildings each takes the place of).

    ~/bl/bin/python scripts/blender/vancouver.py OUT_DIR [id ...]
    node scripts/pack-ride-art.mjs --light --to drive/public/cities/kit/icons OUT_DIR/*.glb

Each is worked from its own footprint and storey heights on the open map (metres, y up, +x along the
heading icon-places.js gives it, +z to the right of that), and from what it's known to look like.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import export, mat, reset  # noqa: E402
from mathutils import Vector  # noqa: E402
from mason import TAU, Frame, Kit, around, mix  # noqa: E402

HALF = math.pi / 2


def glass(tone=0x5C7F8C):
    return mat("glass_%06x" % tone, tone, 0.12, 0.45)


def wall(p, q, inside, y=0.0):
    """The frame of the wall from p to q ( x, z ), facing away from `inside`, and half its length."""
    w = math.dist(p, q)
    t = ((q[0] - p[0]) / w, (q[1] - p[1]) / w)
    m = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)
    n = (t[1], -t[0])
    if n[0] * (m[0] - inside[0]) + n[1] * (m[1] - inside[1]) < 0:
        n = (-n[0], -n[1])
    return Frame((m[0], y, m[1]), t, n), w / 2


def middle(pts):
    return (sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts))


def block(k, m, g, pts, y0, y1, bay=3.4, floor=3.6, frame=(0.2, 0.24), deep=0.35, roof=None, lip=0.9, inside=None):
    """A storeyed block on a ( convex ) plan, windows all round, a parapet and a flat roof."""
    c = inside or middle(pts)
    for i, p in enumerate(pts):
        F, h = wall(p, pts[(i + 1) % len(pts)], c)
        if g:
            k.facade(m, g, F, -h, h, y0, y1, max(1, round(2 * h / bay)), max(1, round((y1 - y0) / floor)), frame, deep)
        else:
            k.poly(m, F(-h, y0), F(h, y0), F(h, y1), F(-h, y1))
        if lip:
            k.cornice(m, F, -h - 0.2, h + 0.2, [(0, y1 - 0.5), (0.3, y1 - 0.4), (0.3, y1 + lip), (-0.4, y1 + lip), (-0.4, y1)], False)
    k.poly(roof or m, *[(x, y1, z) for x, z in pts])


def oblong(x0, x1, z0, z1):
    return [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]


def scaled(pts, q, c=None):
    c = c or middle(pts)
    return [(c[0] + (x - c[0]) * q, c[1] + (z - c[1]) * q) for x, z in pts]


def public_library():
    # The Central Library: a glass box of books inside an oval, colonnaded wall the colour of sandstone,
    # broken open at its corners, with a second arm of the wall sweeping round the square's far side.
    k = Kit()
    sand = mat("travertine", 0xC79F86, 0.9)
    pale = mat("lib_cap", 0xD8B79F, 0.9)
    inner = glass(0x54727A)
    dark = mat("lib_dark", 0x4B3F39, 0.9)
    frame = mat("lib_frame", 0xA9B4B4, 0.5, 0.2)
    roof = mat("lib_roof", 0xA8A096, 0.95)
    green = mat("lib_garden", 0x6E8A4E, 1.0)
    cx, cz = -4.5, -4.5

    def ring(points, tall, thick, tiers):
        """A stretch of the colonnade: tiers of paired columns with deep openings, both faces."""
        n = len(points) - 1
        for i in range(n):
            p, q = points[i], points[i + 1]
            F, h = wall(p, q, (cx, cz))
            y = 0.0
            for t, (high, wide) in enumerate(tiers):
                bays = 1 if t == 0 else 2
                for b in range(bays):
                    a0, a1 = mix(-h, h, b / bays), mix(-h, h, (b + 1) / bays)
                    mid, half = (a0 + a1) / 2, (a1 - a0) / 2 * wide
                    top = y + high
                    # Its piers, its lintel, the dark behind.
                    for s0, s1 in ((a0, mid - half), (mid + half, a1)):
                        k.box(sand, (s1 - s0, high - 1.0, thick), ((s0 + s1) / 2, y, -thick / 2), F)
                    k.box(sand, (a1 - a0 + 0.02, 1.0, thick), (mid, top - 1.0, -thick / 2), F)
                    if t:
                        k.poly(dark, F(mid - half, y, -thick * 0.8), F(mid + half, y, -thick * 0.8), F(mid + half, top - 1, -thick * 0.8), F(mid - half, top - 1, -thick * 0.8))
                        k.box(pale, (half * 2, 0.35, 0.5), (mid, y, -0.1), F)
                k.box(pale, (h * 2 + 0.3, 0.55, thick + 0.9), (0, y + high - 0.45, -thick / 2), F)
                y += high
            k.box(pale, (h * 2 + 0.35, 1.1, thick + 1.5), (0, y - 0.3, -thick / 2), F)

    tiers = [(8.6, 0.72), (6.2, 0.6), (6.2, 0.6), (6.2, 0.6), (6.2, 0.6), (5.6, 0.62)]
    oval = lambda a, r=1.0: (cx + math.cos(a) * 47 * r, cz + math.sin(a) * 34.5 * r)  # noqa: E731
    arc = lambda a, b, r=1.0: [oval(mix(a, b, i / max(1, round((b - a) * 41 / 5.4))), r) for i in range(max(1, round((b - a) * 41 / 5.4)) + 1)]  # noqa: E731
    deg = math.radians
    ring(arc(deg(-128), deg(-52), 1.0), 39, 1.6, tiers)
    ring(arc(deg(-42), deg(48), 1.0), 39, 1.6, tiers)
    ring(arc(deg(132), deg(222), 1.0), 39, 1.6, tiers)
    # The reading galleries between the oval and the box: glass, with bridges over a gap.
    for a, b in ((-126, -54), (-40, 46), (134, 220)):
        pts = arc(deg(a), deg(b), 0.93)
        for p, q in zip(pts, pts[1:]):
            F, h = wall(p, q, (cx, cz))
            k.facade(frame, inner, F, -h, h, 0, 36.5, 2, 9, (0.06, 0.1), 0.2)
        k.poly(roof, *[(x, 36.5, z) for x, z in pts])
    # The box itself, its garden on top.
    box = oblong(-35.5, 25.5, -27, 17.5)
    block(k, frame, inner, box, 0, 34, 4.4, 3.8, (0.07, 0.14), 0.3, green, 1.2)
    block(k, frame, inner, oblong(-34.5, 24.5, -18, 12), 34, 38, 4.4, 4, (0.07, 0.14), 0.3, roof, 0.8)
    # The arm that sweeps round, and the glass concourse between it and the library.
    arm = [(-73, -4), (-69.5, 3), (-65, 9.6), (-59.5, 15.6), (-53, 21), (-45.5, 26), (-37, 30.4), (-28, 34), (-18.5, 36.6), (-9, 38), (0.5, 38.2), (10, 37), (19, 34.6), (27.5, 31)]
    ring(arm, 24, 1.8, tiers[:4])
    back = [p for p in arm if p[0] > -48]
    k.grid(inner, [[(x, 21.5, z - 1.8) for x, z in back], [(x * 0.86 - 1, 24.5, 17.5) for x, z in back]], angle=20)
    for x, z in back:
        k.pipe(frame, [(x, 21.6, z - 1.8), (x * 0.86 - 1, 24.7, 17.5)], 0.22, 4)
    return k.node("public-library", 7.0, 0.45, 12)


def sun_tower():
    # Eight storeys of brick and stone with nine caryatids under the cornice, a six-sided tower on it,
    # and the steel dome painted the green of old copper.
    k = Kit()
    brick = mat("oldbrick", 0xB08A6C, 0.92)
    stone = mat("stone", 0xCDBFA6, 0.88)
    copper = mat("copper", 0x6FA28C, 0.6, 0.1)
    dark = glass(0x3D4B50)
    roof = mat("st_roof", 0x8B8780, 0.95)
    base = [(-15, -11.6), (1.6, -9.3), (11.1, -8.2), (18.3, 11.6), (-18.2, 11.6)]
    block(k, stone, dark, scaled(base, 1.0), 0, 6.5, 3.6, 6.5, (0.16, 0.12), 0.6, None, 0.4)
    block(k, brick, dark, base, 6.5, 29, 2.8, 3.7, (0.28, 0.24), 0.4, roof, 0)
    for i, p in enumerate(base):
        F, h = wall(p, base[(i + 1) % 5], (0, 0))
        k.cornice(stone, F, -h - 1.2, h + 1.2, [(0, 27.6), (0.5, 28), (0.6, 28.8), (1.5, 29.4), (1.6, 30.2), (0.2, 30.4), (-0.5, 30.4), (-0.5, 29)])
        for j in range(round(h)):
            k.box(stone, (0.4, 0.9, 1.0), (mix(-h, h, (j + 0.5) / round(h)), 28.3, 0.5), F)
    hexa = [(-4.1, -2.2), (1.6, -9.3), (11.1, -8.2), (14.2, 0.8), (8.5, 7.5), (-0.7, 6.4)]
    c = middle(hexa)
    block(k, brick, dark, hexa, 29, 62, 2.4, 3.6, (0.27, 0.24), 0.35, roof, 0)
    block(k, stone, dark, hexa, 62, 66, 2.4, 4.0, (0.22, 0.16), 0.5, roof, 0)
    for i, p in enumerate(hexa):
        F, h = wall(p, hexa[(i + 1) % 6], c)
        for y, d in ((32, 0.35), (61.4, 0.7), (65.6, 1.3)):
            k.cornice(stone, F, -h - d * 0.58, h + d * 0.58, [(0, y - d * 0.8), (d, y), (d, y + 0.7), (0, y + 0.8)])
    # The dome: a drum of round windows, ribs drawn up to a lantern.
    r = 7.6
    k.turned(copper, [(r + 0.5, 66), (r + 0.5, 67), (r, 67.2), (r, 70)], 24, (c[0], 0, c[1]))
    for i in range(12):
        F = around(TAU * (i + 0.5) / 12, r, 0, c[0], c[1])
        k.arch(copper, F, -1.9, 1.9, 67.2, 71.6, 0, 0.95, 69.4, 67.7, 0.4, 6, (0.35, 0.35), dark)
    dome = [(r + 0.3, 71.2), (r + 0.4, 71.8), (7.3, 72.4), (6.95, 74), (6.1, 76), (4.8, 77.8), (3.2, 79), (1.9, 79.6)]
    k.turned(copper, dome, 36, (c[0], 0, c[1]))
    for i in range(12):
        a = TAU * i / 12
        k.pipe(copper, [(c[0] + math.cos(a) * q, y + 0.05, c[1] + math.sin(a) * q) for q, y in dome[2:]], 0.2, 5)
    k.turned(copper, [(1.9, 79.6), (2.1, 79.8), (1.5, 80.1), (1.4, 82.2), (1.8, 82.4), (1.2, 83.4), (0.3, 84.4), (0.2, 86)], 12, (c[0], 0, c[1]))
    k.pipe(stone, [(c[0], 86, c[1]), (c[0], 92, c[1])], 0.12, 5)
    return k.node("sun-tower", 6.0, 0.45, 14)


def marine_building():
    # Art deco: buff brick trimmed in pale terracotta, piers running unbroken up a tower that steps in
    # to a copper-green pyramid with gold at its edges.
    k = Kit()
    buff = mat("oldbrick", 0xC0A584, 0.9)
    trim = mat("stone", 0xE3D8C2, 0.85)
    copper = mat("copper", 0x7FAE97, 0.6, 0.1)
    gold = mat("mb_gold", 0xD8B45E, 0.35, 0.6)
    dark = glass(0x36454C)
    roof = mat("mb_roof", 0x98948B, 0.95)

    def tier(w, l, y0, y1, bays):
        for ax, az, half, far in ((1, 0, l, w), (-1, 0, l, w), (0, 1, w, l), (0, -1, w, l)):
            F = Frame((ax * far, 0, az * far), (-az, ax), (ax, az))
            n = max(2, round(bays * half / 9))
            k.facade(buff, dark, F, -half, half, y0, y1, n, max(1, round((y1 - y0) / 3.6)), (0.26, 0.2), 0.45)
            for i in range(n + 1):
                k.box(buff if i % 2 else trim, (0.8, y1 - y0 + 1.6, 0.8), (mix(-half, half, i / n), y0, 0.1), F, 0.92)
            k.box(trim, (half * 2 + 0.6, 1.3, 0.7), (0, y1 - 1.0, 0.1), F)
            for i in range(n * 2):
                k.box(trim, (0.5, 1.0, 0.5), (mix(-half, half, (i + 0.5) / n / 2), y1 + 0.3, 0.1), F, 0.5)
        k.poly(roof, (w, y1, l), (-w, y1, l), (-w, y1, -l), (w, y1, -l))

    tier(13.2, 13.2, 0, 40, 7)
    tier(11.2, 11.2, 40, 62, 6)
    tier(8.8, 8.8, 62, 74, 6)
    tier(6.6, 6.6, 74, 83, 6)
    k.grid(copper, [[(a * q, y, b * q) for a, b in ((1, 1), (-1, 1), (-1, -1), (1, -1))] for q, y in ((6.0, 83.6), (4.4, 87), (2.2, 92), (0.5, 96.5))], True, 20)
    for a, b in ((1, 1), (-1, 1), (-1, -1), (1, -1)):
        k.pipe(gold, [(a * q, y, b * q) for q, y in ((6.0, 83.7), (4.4, 87.1), (2.2, 92.1), (0.5, 96.6))], 0.22, 5)
    k.pipe(gold, [(0, 96, 0), (0, 101, 0)], 0.16, 5, 0.05)
    # The great arched door on Burrard, its rays of terracotta.
    for ax, az in ((0, -1), (-1, 0)):
        F = Frame((ax * 13.2, 0, az * 13.2), (-az, ax), (ax, az))
        k.arch(trim, lambda s, y, d=0, F=F: F(s, y, d + 1.1), -4.6, 4.6, 0, 13, 0, 3.0, 7.4, None, 1.0, 10, (0.8, 0.4), gold)
        for i in range(7):
            a = math.pi * (i + 0.5) / 7
            k.pipe(gold, [F(math.cos(a) * 3.1, 7.4 + math.sin(a) * 3.1, 1.4), F(math.cos(a) * 4.3, 7.4 + math.sin(a) * 4.3, 1.4)], 0.13, 4)
    return k.node("marine-building", 6.0, 0.45, 14)


def dominion_building():
    # Vancouver's first skyscraper: red brick and yellow terracotta, its top storeys one tall mansard.
    k = Kit()
    brick = mat("oldbrick", 0xA8573F, 0.92)
    cream = mat("stone", 0xD9BE8C, 0.88)
    slate = mat("db_mansard", 0x7E3B30, 0.75)
    dark = glass(0x3C464A)
    roof = mat("db_roof", 0x84807A, 0.95)
    plan = [(-12.8, -13.4), (12.2, 0), (5.6, 13.4), (-25, 13.4), (-26.4, 10)]
    c = middle(plan)
    block(k, cream, dark, plan, 0, 11.5, 3.6, 5.7, (0.16, 0.16), 0.6, None, 0)
    block(k, brick, dark, plan, 11.5, 38, 2.7, 3.55, (0.3, 0.24), 0.4, None, 0)
    block(k, cream, dark, plan, 38, 42, 2.7, 4, (0.24, 0.2), 0.5, roof, 0)
    top = scaled(plan, 0.84, c)
    k.grid(slate, [[(x, y, z) for x, z in scaled(plan, q, c)] for q, y in ((1.0, 43), (0.95, 46), (0.88, 50.4), (0.84, 51.5))], True, 20)
    k.poly(roof, *[(x, 51.5, z) for x, z in top])
    for i, p in enumerate(plan):
        F, h = wall(p, plan[(i + 1) % 5], c)
        for y, d in ((11.4, 0.7), (37.8, 0.6), (42, 1.7)):
            k.cornice(cream, F, -h - d * 0.5, h + d * 0.5, [(0, y - d * 0.7), (d * 0.5, y - 0.3), (d, y), (d, y + 0.6), (0, y + 1)])
        n = max(1, round(2 * h / 4.2))
        for j in range(n):
            s = mix(-h, h, (j + 0.5) / n)
            k.box(cream, (2.0, 3.6, 2.6), (s, 43.4, -1.7), F)
            k.poly(dark, F(s - 0.65, 44, -0.38), F(s + 0.65, 44, -0.38), F(s + 0.65, 46.4, -0.38), F(s - 0.65, 46.4, -0.38))
            k.box(cream, (2.5, 0.5, 3.0), (s, 47, -1.6), F, 0.7)
        for s in ((-h, h) if h > 5 else ()):
            k.box(brick, (1.0, 26.5, 0.5), (s * 0.97, 11.5, 0.1), F)
    return k.node("dominion-building", 6.0, 0.45, 14)


def city_hall():
    # Vancouver City Hall: a white, symmetrical stack of blocks in deco piers, a clock high on each side.
    k = Kit()
    white = mat("cast", 0xDCDAD2, 0.85)
    trim = mat("stone", 0xECEAE3, 0.85)
    dark = glass(0x4A5B63)
    roof = mat("ch_roof", 0xA9A79F, 0.95)
    face = mat("ch_clock", 0x24343E, 0.5)
    neon = mat("ch_neon", 0xE8533C, 0.5, 0, 0xE8533C, 1.4)

    def stack(x0, x1, z0, z1, y0, y1):
        for p, q in ((0, 1), (1, 2), (2, 3), (3, 0)):
            pts = oblong(x0, x1, z0, z1)
            F, h = wall(pts[p], pts[q], middle(pts))
            n = max(1, round(2 * h / 3.0))
            k.facade(white, dark, F, -h, h, y0, y1 - 1.6, n, max(1, round((y1 - y0 - 1.6) / 3.7)), (0.27, 0.2), 0.45)
            k.poly(white, F(-h, y1 - 1.6), F(h, y1 - 1.6), F(h, y1), F(-h, y1))
            for i in range(n + 1):
                k.box(trim, (0.7, y1 - y0, 0.6), (mix(-h, h, i / n), y0, 0.05), F)
            k.cornice(trim, F, -h, h, [(0, y1 - 0.4), (0.35, y1), (0.35, y1 + 0.9), (-0.4, y1 + 0.9), (-0.4, y1)], False)
        k.poly(roof, *[(x, y1, z) for x, z in oblong(x0, x1, z0, z1)])

    stack(-38, 38, -7, 13, 0, 14)
    stack(-33, 33, -13, 17, 0, 10)
    stack(-29.5, 29.5, -7.6, 7.4, 10, 20.5)
    stack(-15, 15, -6.6, 6.2, 20.5, 34)
    stack(-6.8, 6.8, -9.8, 9.6, 0, 50)
    stack(-5, 5, -6, 6, 50, 56)
    k.box(trim, (4.6, 3.4, 6.6), (0, 56, 0), taper=0.8)
    k.pipe(trim, [(0, 59, 0), (0, 70, 0)], 0.16, 5)
    for ax, az, far in ((1, 0, 5.1), (-1, 0, 5.1), (0, 1, 6.1), (0, -1, 6.1)):
        F = Frame((ax * far, 53, az * far), (-az, ax), (ax, az))
        disc = lambda r, d: [F(math.cos(TAU * i / 24) * r, math.sin(TAU * i / 24) * r, d) for i in range(24)]  # noqa: E731
        k.poly(trim, *disc(2.5, 0.42))
        k.grid(trim, [disc(2.5, 0), disc(2.5, 0.42)], True)
        k.poly(face, *disc(2.2, 0.5))
        for i in range(12):
            a = TAU * i / 12
            k.box(neon, (0.2, 0.42, 0.06), (math.sin(a) * 1.8, math.cos(a) * 1.8 - 0.2, 0.55), F)
        k.pipe(neon, [F(0, 0, 0.6), F(0, 1.45, 0.6)], 0.07, 4)
        k.pipe(neon, [F(0, 0, 0.6), F(0.95, -0.5, 0.6)], 0.09, 4)
    for i in range(6):
        k.box(trim, (12 + i * 0.7, 0.35, 0.8), (0, 2.1 - i * 0.35, -13.4 - i * 0.8))
    return k.node("vancouver-city-hall", 6.0, 0.5, 14)


def vancouver_house():
    # The tower that starts as a thin triangle squeezed beside the bridge and twists out, floor by
    # floor, to a full rectangle 49 storeys up: a honeycomb of white boxes round copper balconies.
    k = Kit()
    white = mat("vh_white", 0xE4E2DC, 0.6)
    copper = mat("vh_copper", 0xA7714C, 0.5, 0.25)
    dark = glass(0x55717C)
    roof = mat("vh_roof", 0xB9B6AE, 0.95)
    # Corners of the plan at the top, and how far along the far side it starts from.
    a, b, c, d = (-15.5, -21.4), (23.5, -2.8), (11.4, 22.8), (-27.5, 4.2)
    n = 51
    tall = 157.0

    def plan(t):
        # (The corner by the bridge grows out along a curve till it's square, about two thirds up.)
        q = min(1.0, t / 0.72)
        e = q * q * (3 - 2 * q)
        return [a, b, (mix(b[0] - 1.2, c[0], e), mix(b[1] + 2.6, c[1], e)), d]

    for f in range(n):
        y0, y1 = tall * f / n, tall * (f + 1) / n
        pts = plan((f + 0.5) / n)
        m = middle(pts)
        for i in range(4):
            F, h = wall(pts[i], pts[(i + 1) % 4], m)
            bays = max(1, round(2 * h / 4.4))
            w = 2 * h / bays
            k.poly(dark, F(-h, y0, -1.2), F(h, y0, -1.2), F(h, y1, -1.2), F(-h, y1, -1.2))
            k.box(white, (h * 2 + 0.3, 0.42, 1.7), (0, y1 - 0.42, -0.55), F)
            for j in range(bays + 1):
                # (Boxes two storeys tall, each pair a bay along from the last.)
                if (j + f // 2) % 2 == 0 or j in (0, bays):
                    k.box(white, (0.4, y1 - y0, 1.6), (-h + j * w, y0, -0.55), F)
            for j in range(bays):
                if (j + f // 2) % 2:
                    k.poly(copper, F(-h + j * w, y0, -0.5), F(-h + (j + 1) * w, y0, -0.5), F(-h + (j + 1) * w, y0 + 1.1, -0.5), F(-h + j * w, y0 + 1.1, -0.5))
    k.poly(roof, *[(x, tall, z) for x, z in plan(1)])
    core = scaled(plan(1), 0.45)
    block(k, white, None, core, tall, tall + 5, roof=roof, lip=0.4)
    return k.node("vancouver-house", 3.0, 0.5, 8, True)


def planetarium():
    # The planetarium: a white concrete cone shaped like a Haida woven hat, on the museum's round hall.
    k = Kit()
    white = mat("cast", 0xE9E7E0, 0.75)
    grey = mat("pl_grey", 0xC9C6BD, 0.85)
    dark = glass(0x4B626B)
    k.turned(grey, [(20.5, 0), (20.5, 1.2)], 60)
    n = 40
    for i in range(n):
        F = around(TAU * i / n, 20.2)
        w = 20.2 * math.tan(math.pi / n)
        k.facade(white, dark, F, -w, w, 1.2, 8.2, 1, 1, (0.18, 0.06), 0.8)
        k.box(white, (0.7, 8.2, 1.6), (-w, 0, 0.5), F)
    k.turned(white, [(20, 8.2), (22.4, 8.4), (22.6, 9.6), (21.8, 9.8), (17.2, 11.2), (13.8, 13.2), (11.2, 15.8), (9.3, 18.8), (7.9, 21.6), (7.0, 23.4), (6.7, 24.4), (6.3, 24.4), (6.0, 23.4), (0, 23.0)], 72, angle=30)
    for i in range(36):
        a = TAU * i / 36
        k.pipe(white, [(math.cos(a) * r, y + 0.04, math.sin(a) * r) for r, y in ((21.8, 9.8), (17.2, 11.2), (13.8, 13.2), (11.2, 15.8), (9.3, 18.8), (7.9, 21.6), (7.0, 23.4))], 0.1, 4)
    # The steel crab in its pool before the door.
    steel = mat("pl_steel", 0xC7CDD1, 0.25, 0.7)
    water = mat("pl_water", 0x5E8EA0, 0.1, 0.2)
    at = (24, 24)
    k.turned(grey, [(8, 0), (8, 0.8), (7.4, 0.8), (7.4, 0.5)], 40, (at[0], 0, at[1]))
    k.turned(water, [(7.4, 0.55), (0, 0.55)], 40, (at[0], 0, at[1]))
    k.pipe(grey, [(at[0], 0.5, at[1]), (at[0], 2.4, at[1])], 1.0, 8, 0.7)
    k.ball(steel, 1.7, (at[0], 3.6, at[1]), (1.3, 0.5, 1), 14, 8)
    for s in (-1, 1):
        for j in range(4):
            q = -0.9 + j * 0.62
            k.pipe(steel, [(at[0] + s * 1.6, 3.5, at[1] + q * 0.8), (at[0] + s * 3.0, 4.5, at[1] + q * 1.7), (at[0] + s * 4.2, 2.4, at[1] + q * 2.3)], [0.2, 0.17, 0.05], 5)
        k.pipe(steel, [(at[0] + s * 1.2, 3.8, at[1] - 1.2), (at[0] + s * 2.5, 5.0, at[1] - 2.6), (at[0] + s * 1.5, 6.6, at[1] - 3.2)], [0.26, 0.34, 0.1], 6)
        k.pipe(steel, [(at[0] + s * 2.4, 5.0, at[1] - 2.6), (at[0] + s * 2.6, 6.4, at[1] - 3.4)], [0.28, 0.06], 6)
    return k.node("planetarium", 6.0, 0.5, 16)


def bloedel_conservatory():
    # The Bloedel Conservatory: a clear dome of triangles over a jungle, on the park's hilltop plaza.
    k = Kit()
    frame = mat("bl_frame", 0xDDE2E2, 0.4, 0.3)
    skin = mat("bl_skin", 0xA9C3BE, 0.12, 0.3)
    leaf = mat("bl_leaf", 0x4F7A45, 0.35, 0.15)
    base = mat("cast", 0xC9C5BB, 0.9)
    R, H = 21.4, 21.0
    k.turned(base, [(R + 1.4, 0), (R + 1.4, 1.8), (R, 2.0), (0, 2.0)], 48)
    rings = 9
    P = lambda i, j: (math.sin(HALF * (rings - i) / rings) * R * math.cos(TAU * (j + (i % 2) / 2) / 32), 2.0 + (H - 2) * math.cos(HALF * (rings - i) / rings), math.sin(HALF * (rings - i) / rings) * R * math.sin(TAU * (j + (i % 2) / 2) / 32))  # noqa: E731
    for i in range(rings):
        for j in range(32):
            a, b = P(i, j), P(i, j + 1)
            c, d = P(i + 1, j + (i % 2)), P(i + 1, j + (i % 2) - 1)
            m = leaf if i < 4 and (i * 7 + j * 5) % 3 else skin
            for tri in ((a, b, c), (a, c, d)):
                mid = tuple(sum(v[q] for v in tri) / 3 for q in range(3))
                out = tuple(mid[q] * 1.012 + (0.02 if q == 1 else 0) for q in range(3))
                for q in range(3):
                    k.poly(m, tri[q], tri[(q + 1) % 3], out)
            for p, q in ((a, b), (a, c), (a, d)):
                k.pipe(frame, [p, q], 0.09, 3, caps=False)
    for a in (0.0, math.pi):
        F = around(a, R + 1.2)
        k.box(base, (7, 4.4, 4), (0, 0, 0), F)
        k.poly(glass(), F(-2.6, 0.4, 2.03), F(2.6, 0.4, 2.03), F(2.6, 3.6, 2.03), F(-2.6, 3.6, 2.03))
    return k.node("bloedel-conservatory", 5.0, 0.55, 12)


def rogers_arena():
    # The hockey arena: a rounded bowl of pale panels over a glass concourse, a shallow dome of a roof.
    k = Kit()
    panel = mat("ra_panel", 0xD3D5D4, 0.55, 0.05)
    grey = mat("ra_grey", 0x9DA1A2, 0.85)
    blue = glass(0x47708C)
    band = mat("ra_band", 0x27506F, 0.5)
    roof = mat("ra_roof", 0xE3E6E6, 0.7)
    dark = mat("ra_dark", 0x474C4F, 0.8)
    n = 64
    A, B, tilt = 65.0, 50.0, math.radians(-24)

    def edge(i, q=1.0, y=0.0, power=2.7):
        t = TAU * i / n
        c, s = math.cos(t), math.sin(t)
        x, z = math.copysign(abs(c) ** (2 / power), c) * A * q, math.copysign(abs(s) ** (2 / power), s) * B * q
        return (x * math.cos(tilt) - z * math.sin(tilt), y, x * math.sin(tilt) + z * math.cos(tilt))

    for i in range(n):
        p, q = edge(i), edge(i + 1)
        F, h = wall((p[0], p[2]), (q[0], q[2]), (0, 0))
        k.facade(grey, blue, F, -h, h, 0, 7.5, max(1, round(h / 1.6)), 1, (0.08, 0.08), 0.6)
        if i % 16 in (6, 7, 8, 9):
            # The tall glass halls at its corners.
            k.facade(panel, blue, F, -h, h, 8.2, 25, max(1, round(h / 1.6)), 5, (0.05, 0.05), 0.25)
        else:
            k.facade(panel, panel, F, -h, h, 8.2, 25, max(1, round(h / 2.2)), 4, (0.03, 0.04), 0.12)
        k.box(band, (h * 2 + 0.2, 2.2, 0.5), (0, 19.2, 0.1), F)
    loop = lambda q, y: [edge(i, q, y) for i in range(n)]  # noqa: E731
    k.grid(panel, [loop(1.0, 7.4), loop(1.02, 7.6), loop(1.02, 8.2), loop(1.0, 8.3)], True, 30)
    k.grid(roof, [loop(1.0, 25), loop(1.025, 25.2), loop(1.03, 26.6), loop(0.99, 27.2), loop(0.92, 28.4), loop(0.8, 30.6), loop(0.62, 32.8), loop(0.4, 34.3), loop(0.18, 35), loop(0.02, 35.2)], True, 30)
    for i in range(0, n, 4):
        k.pipe(panel, [edge(i, q, y + 0.1) for q, y in ((0.99, 27.2), (0.92, 28.4), (0.8, 30.6), (0.62, 32.8), (0.4, 34.3), (0.18, 35))], 0.3, 4)
    for x, z in ((-14, 5), (12, -8), (20, 10), (-22, -10)):
        k.box(dark, (6, 1.8, 4), (x, 33.4, z))
    # Its wide steps to the street.
    F = around(math.radians(-90) + tilt, B + 3)
    for j in range(6):
        k.box(grey, (34, 0.35, 1.2), (0, 1.75 - j * 0.35, j * 1.1), F)
    return k.node("rogers-arena", 7.0, 0.5, 10)


def convention_centre():
    # The Convention Centre's west hall: six acres of meadow for a roof, folded like the hills behind it,
    # over walls of clear glass on the water.
    k = Kit()
    grass = mat("cc_meadow", 0x7D8A4B, 1.0)
    grass2 = mat("cc_meadow2", 0x8E9552, 1.0)
    grass3 = mat("cc_meadow3", 0x6B8045, 1.0)
    white = mat("cc_white", 0xE6E7E3, 0.6)
    clear = glass(0x6B94A0)
    grey = mat("cast", 0xB9B6AE, 0.9)
    wood = mat("cc_wood", 0xA9794C, 0.8)
    # Its plan's corners and the roof's height at each.
    V = {"a": (-52, -67, 17), "b": (15, -68.5, 21), "c": (38, -69, 13), "d": (101, -69, 26), "e": (73.5, 38, 18), "f": (69.5, 71.5, 13), "g": (-40.5, 71.5, 24), "h": (-57, 65, 19), "i": (-100, 49, 12), "j": (-56, 38, 27), "k": (18, 31.5, 15), "l": (40, 33, 22), "m": (12, 71.5, 14)}
    folds = [("aij", grass3), ("ihj", grass), ("ajk", grass), ("akb", grass2), ("bkl", grass3), ("blc", grass), ("cle", grass2), ("ced", grass), ("jhg", grass2), ("jgm", grass3), ("jmk", grass2), ("kml", grass), ("lmf", grass3), ("lfe", grass)]
    for names, m in folds:
        k.poly(m, *[(V[q][0], V[q][2] + 0.9, V[q][1]) for q in names])
        k.poly(white, *[(V[q][0], V[q][2], V[q][1]) for q in names])
    rim = "abcdefmghi"
    for p, q in zip(rim, rim[1:] + rim[:1]):
        (x0, z0, y0), (x1, z1, y1) = V[p], V[q]
        k.poly(white, (x0, y0 - 0.2, z0), (x1, y1 - 0.2, z1), (x1, y1 + 1.3, z1), (x0, y0 + 1.3, z0))
        inset = lambda x, z: (x * 0.965 + 0.3, z * 0.955)  # noqa: E731
        F, h = wall(inset(x0, z0), inset(x1, z1), (0, 0))
        flip = (F(h, 0)[0] - inset(x1, z1)[0]) ** 2 + (F(h, 0)[2] - inset(x1, z1)[1]) ** 2 > 1
        ya, yb = (y1, y0) if flip else (y0, y1)
        n = max(2, round(h * 2 / 4.6))
        k.panels(white, lambda u, v, d, F=F, h=h, ya=ya, yb=yb: F(mix(-h, h, u), mix(4.2, mix(ya, yb, u), v), d), n, 3, (0.05, 0.04), 0.3, clear)
        k.poly(wood, F(-h, 4.2, -5), F(h, 4.2, -5), F(h, yb - 0.5, -5), F(-h, ya - 0.5, -5))
        k.box(grey, (h * 2 + 6, 4.2, 9), (0, 0, 0), F)
    k.poly(grey, *[(V[q][0] * 0.98, 4.2, V[q][1] * 0.98) for q in rim])
    return k.node("convention-centre", 9.0, 0.55, 12)


def burrard_bridge():
    # The Burrard Bridge's gateways: at each end of its steel span a pair of tall concrete towers, joined
    # over the road by a gallery with lit windows and the city's arms. The deck itself is the map's.
    k = Kit()
    cast = mat("cast", 0xCFC7B4, 0.88)
    trim = mat("stone", 0xDDD6C4, 0.85)
    dark = glass(0x5A6A6C)
    red = mat("bb_tile", 0xA4553C, 0.8)
    lamp = mat("bb_lamp", 0xFFE9BC, 0.5, 0, 0xFFD98A, 1.2)
    steel = mat("bb_steel", 0x8C968F, 0.6, 0.25)
    DECK, half, reach = 28.6, 46.0, 11.4
    for end in (-half, half):
        for side in (-1, 1):
            z = side * (reach + 1.6)
            # The pier in the water, stepped; the tower on it past the deck.
            k.box(cast, (13, 5, 11), (end, -4, z), taper=0.94)
            k.box(cast, (9.4, 26, 7.6), (end, 1, z), taper=0.93)
            k.box(cast, (7.6, 13.5, 4.6), (end, 27, z), taper=0.98)
            for ax, az, far, w in ((1, 0, 3.8, 1.5), (-1, 0, 3.8, 1.5), (0, side, 2.3, 2.6)):
                F = Frame((end + ax * far, 27, z + az * far), (-az, ax), (ax, az))
                for i in range(3 if ax else 5):
                    k.box(trim, (0.42, 12.6, 0.4), (mix(-w, w, i / (2 if ax else 4)), 0.5, 0), F)
            k.box(trim, (8.6, 0.9, 5.6), (end, 40.2, z))
            k.box(cast, (6.6, 2.6, 3.8), (end, 41, z), taper=0.86)
            k.box(red, (5.8, 1.2, 3.2), (end, 43.6, z), taper=0.4)
            k.turned(lamp, [(0.05, 34), (0.55, 34.3), (0.7, 35.6), (0.5, 36.4), (0.05, 36.6)], 8, (end + 4.4, 0, z))
            k.turned(lamp, [(0.05, 34), (0.55, 34.3), (0.7, 35.6), (0.5, 36.4), (0.05, 36.6)], 8, (end - 4.4, 0, z))
        # The cross walls under the deck, the gallery over it.
        k.box(cast, (6.4, 3.2, reach * 2), (end, 22.4, 0))
        for sx in (-1, 1):
            F = Frame((end + sx * 2.6, 0, 0), (0, sx), (sx, 0))
            n = 9
            for i in range(n):
                a, b = mix(-reach, reach, i / n), mix(-reach, reach, (i + 1) / n)
                k.arch(cast, F, a, b, 36.6, 41.4, (a + b) / 2, (b - a) * 0.3, 39.2, 37.5, 0.5, 6, None, dark)
            # A shallow arch under it, over the road.
            pts = [mix(-reach, reach, i / 20) for i in range(21)]
            k.grid(cast, [[F(s, 36.6, 0) for s in pts], [F(s, 36.4 - 2.6 * (abs(s) / reach) ** 3, 0) for s in pts], [F(s, 36.4 - 2.6 * (abs(s) / reach) ** 3, -5.2) for s in pts]], angle=20)
            k.cornice(trim, F, -reach, reach, [(0, 41), (0.5, 41.4), (0.5, 42.3), (-0.3, 42.4)], False)
            k.box(trim, (4.2, 3.6, 0.7), (0, 40.4, 0.2), F, 0.8)
        k.box(red, (5.0, 1.4, reach * 2), (end, 42.2, 0), taper=0.96)
    # The span's steel under the road: two trusses.
    for z in (-reach + 2, reach - 2):
        n = 12
        low = lambda t: DECK - 3 - 6.5 * (1 - 0.45 * math.sin(math.pi * t))  # noqa: E731
        for i in range(n):
            x0, x1 = mix(-half + 4, half - 4, i / n), mix(-half + 4, half - 4, (i + 1) / n)
            y0, y1 = low(i / n), low((i + 1) / n)
            k.pipe(steel, [(x0, y0, z), (x1, y1, z)], 0.5, 4, angle=30)
            k.pipe(steel, [(x0, DECK - 2.0, z), (x1, DECK - 2.0, z)], 0.5, 4, angle=30)
            k.pipe(steel, [(x0, y0, z), (x0, DECK - 2.0, z)], 0.3, 4, angle=30)
            k.pipe(steel, [(x0, y0, z), (x1, DECK - 2.0, z)] if i < n / 2 else [(x0, DECK - 2.0, z), (x1, y1, z)], 0.32, 4, angle=30)
    return k.node("burrard-bridge", 6.0, 0.5, 14, False)


def capilano_bridge():
    # The Capilano Suspension Bridge, 1956 on ropes first strung in 1889: a cedar walk 137 m long that sags between the canyon's
    # rims, two steel cables at hand height, two more under the planks, wire rope down from one to the other, mesh to the elbow.
    # y = 0 is the river; the walk is wide enough here to drive.
    k = Kit()
    cedar = [mat("cb_cedar%d" % i, c, 0.9) for i, c in enumerate((0x8E7A63, 0x7D6A55, 0x9A8770))]
    dark = mat("cb_beam", 0x54463A, 0.92)
    steel = mat("cb_cable", 0x8F9497, 0.5, 0.4)
    wire = mat("cb_wire", 0x6E7376, 0.6, 0.3)
    cast = mat("cast", 0x9C978C, 0.92)
    L, A, B, MID, half = 72.0, 49.2, 47.6, 44.4, 1.72
    deck = lambda x: A + (B - A) * (x + L) / (2 * L) + (MID - (A + B) / 2) * (1 - (x / L) ** 2)  # noqa: E731
    # (The hand cables hang a little flatter than the walk: chest high at the rims, waist high in the middle.)
    hand = lambda x: deck(x) + 1.14 + 0.42 * (x / L) ** 2  # noqa: E731
    n = 48
    xs = [mix(-L, L, i / n) for i in range(n + 1)]
    for side in (-1, 1):
        k.pipe(steel, [(x, hand(x), side * half) for x in xs], 0.055, 6)
        k.pipe(steel, [(x, deck(x) - 0.3, side * (half - 0.35)) for x in xs], 0.06, 5)
        for y in (0.28, 0.72):
            k.pipe(wire, [(x, mix(deck(x), hand(x), y), side * half) for x in xs[::2]], 0.014, 3)
        m = 116
        for i in range(m + 1):
            x = mix(-L + 0.6, L - 0.6, i / m)
            k.pipe(wire, [(x, deck(x) - 0.2, side * (half - 0.06)), (x, hand(x), side * half)], 0.016 if i % 4 else 0.028, 3, caps=False)
    # The planks: laid across in runs of a colour, their ends out past the roadway; a beam under every other.
    m = 240
    for i in range(m):
        x = mix(-L, L, (i + 0.5) / m)
        k.box(cedar[(i * 7 + i // 5) % 3], (2 * L / m - 0.05, 0.09, 2 * half - 0.1), (x, deck(x) - 0.16, 0))
        if i % 4 == 0:
            k.box(dark, (0.14, 0.16, 2 * half + 0.1), (x, deck(x) - 0.33, 0))
    # The ends: a pair of heavy posts, the cables down over them into the block that holds them.
    for end in (-1, 1):
        x, y = end * L, deck(end * L)
        for side in (-1, 1):
            z = side * (half + 0.24)
            k.box(dark, (0.42, 4.4, 0.42), (x, y - 1.9, z))
            k.box(cedar[1], (0.56, 0.12, 0.56), (x, y + 2.5, z))
            k.box(cast, (3.0, 2.6, 1.0), (x + end * 5.6, y - 1.9, z + side * 0.4))
            k.pipe(steel, [(x, hand(x), side * half), (x + end * 1.6, y + 1.2, z), (x + end * 4.6, y + 0.35, z + side * 0.3)], 0.055, 5)
            # (A rail of poles along the way on to it.)
            for j in range(3):
                k.box(dark, (0.16, 1.5, 0.16), (x + end * (1.2 + j * 1.5), y - 0.3, z + side * 0.1))
            k.box(cedar[0], (4.6, 0.1, 0.14), (x + end * 2.4, y + 1.1, z + side * 0.1))
        k.box(cast, (2.2, 3.0, 2 * half + 1.4), (x + end * 0.9, y - 3.2, 0))
    return k.node("capilano-bridge", 3.0, 0.7, 10, False)


def cement_silos():
    # The cement works on Granville Island: six silos 22 m tall in a row, painted all round, a conveyor along their heads, the grey
    # bins past them, the batching tower and its steel silos behind. (Theirs is a mural by two artists; these patterns are our own.)
    # x runs south-east along the row, z to the south-west; measured off lidar.
    k = Kit()
    paint = [mat("cs_p%d" % i, c, 0.82) for i, c in enumerate((0x1F8A8C, 0xE3A72F, 0x7A3C6E, 0xD9603B, 0x24406B, 0x5E9A47, 0xEFE4C8, 0x2B2A2E))]
    TEAL, OCHRE, PLUM, CORAL, NAVY, LEAF, CREAM, INK = paint
    con, dark = mat("cs_concrete", 0xA7A399, 0.9), mat("cs_dark", 0x3A3936, 0.95)
    clad, rib = mat("cs_clad", 0xA5A89F, 0.7, 0.1), mat("cs_rib", 0x8E9189, 0.7, 0.1)
    steel, pale = mat("cs_steel", 0x6B6F6E, 0.6, 0.3), mat("cs_pale", 0xD6D8D4, 0.55, 0.1)
    R, foot, top, zc, n = 4.05, 4.3, 22.0, 4.7, 40
    tri = lambda a, m: 2 * abs((a * m / TAU) % 1 - 0.5)  # noqa: E731 a zigzag, 0 to 1, m times round
    wave = lambda a, m, p=0.0: 0.5 + 0.5 * math.sin(a * m + p)  # noqa: E731
    flat = lambda y: lambda a: y  # noqa: E731
    # Each silo: its colours upward, and the lines between them, a height for every way round.
    looks = [
        ((NAVY, CREAM, TEAL, OCHRE, CORAL, OCHRE), (lambda a: 7 + 1.6 * tri(a, 8), lambda a: 7.9 + 1.6 * tri(a, 8), lambda a: 15 + 1.1 * wave(a, 4), flat(18.4), flat(19.3))),
        ((LEAF, OCHRE, PLUM, CREAM, PLUM, INK), (flat(6.6), lambda a: 7.6 + 0.8 * wave(a, 9), lambda a: 12 + 2.4 * tri(a, 5), lambda a: 12.9 + 2.4 * tri(a, 5), lambda a: 18 + 1.4 * tri(a, 14))),
        ((CORAL, CREAM, NAVY, TEAL, CREAM, OCHRE), (lambda a: 8.2 + 1.2 * wave(a, 5), lambda a: 9 + 1.2 * wave(a, 5), lambda a: 13.4 + 1.2 * wave(a, 5, 1.6), lambda a: 17 + 1.2 * wave(a, 5, 3.2), lambda a: 17.8 + 1.2 * wave(a, 5, 3.2))),
        ((TEAL, LEAF, OCHRE, CORAL, PLUM, CREAM), (lambda a: 6.4 + 2.6 * tri(a, 6), lambda a: 9.2 + 2.6 * tri(a, 6), lambda a: 12 + 2.6 * tri(a, 6), lambda a: 14.8 + 2.6 * tri(a, 6), flat(19.4))),
        ((INK, CREAM, INK, CREAM, CORAL, TEAL), (flat(5.6), flat(6.9), flat(8.2), lambda a: 9.6 + 3.4 * wave(a, 3), lambda a: 15.6 + 2.2 * wave(a, 3, 2.0))),
        ((PLUM, OCHRE, LEAF, CREAM, LEAF, NAVY), (lambda a: 7.4 + 1.0 * tri(a, 12), flat(10), lambda a: 14 + 1.6 * tri(a, 7), lambda a: 14.8 + 1.6 * tri(a, 7), lambda a: 18.2 + 0.8 * wave(a, 10))),
    ]
    spots = [((10.8, OCHRE, 7), (12.9, CREAM, 7)), ((9.8, CREAM, 9), (16.6, OCHRE, 9)), ((5.8, OCHRE, 10), (12, CREAM, 8)), ((18.6, CREAM, 11),), ((13.6, OCHRE, 6), (19.8, CREAM, 9)), ((8.8, PLUM, 10), (20.4, OCHRE, 8))]
    ring = [TAU * j / n for j in range(n)]
    for i, (colours, lines) in enumerate(looks):
        x = -36.6 + 8.15 * i
        at = lambda a, y, r=R: (x + math.cos(a) * r, y, zc + math.sin(a) * r)  # noqa: E731, B023
        edges = [flat(foot), *lines, flat(top)]
        for c, lo, hi in zip(colours, edges, edges[1:]):
            k.grid(c, [[at(a, lo(a)) for a in ring], [at(a, hi(a)) for a in ring]], True, 60)
        for y, c, m in spots[i]:
            for j in range(m):
                a = TAU * (j + 0.5) / m
                k.poly(c, *[at(a + 0.17 * math.cos(TAU * q / 10), y + 0.17 * R * math.sin(TAU * q / 10), R + 0.05) for q in range(10)])
        # Their feet: four thick legs under a ring, dark between them where the trucks load; a low cone for a roof, a rail round it.
        k.turned(con, [(R, foot), (R, foot - 0.7), (R - 0.5, foot - 0.7)], n, (x, 0, zc))
        k.turned(dark, [(R - 1.6, 0), (R - 1.6, foot)], 16, (x, 0, zc))
        for q in range(4):
            a = TAU * (q + 0.5) / 4
            k.box(colours[0], (1.9, foot - 0.6, 1.9), (x + math.cos(a) * (R - 0.95), 0, zc + math.sin(a) * (R - 0.95)))
        k.turned(con, [(R, top), (R + 0.12, top + 0.05), (R + 0.12, top + 0.3), (R - 0.2, top + 0.3), (0.7, top + 1.1), (0, top + 1.1)], n, (x, 0, zc))
        k.box(steel, (1.1, 1.6, 1.1), (x, top + 1, zc))
    # The gallery along their heads: an open truss, its belt under a hood, past the row and on over the grey bins.
    z0, y0, a, b = 2.0, top + 2.2, -41.0, 41.0
    for z in (z0 - 1.3, z0 + 1.3):
        for y in (y0, y0 + 2.3):
            k.pipe(steel, [(a, y, z), (b, y, z)], 0.11, 4)
        m = 26
        for j in range(m):
            p, q = mix(a, b, j / m), mix(a, b, (j + 1) / m)
            k.pipe(steel, [(p, y0, z), (p, y0 + 2.3, z)], 0.07, 4, caps=False)
            k.pipe(steel, [(p, y0 + 2.3 * (j % 2), z), (q, y0 + 2.3 * (1 - j % 2), z)], 0.06, 4, caps=False)
    k.box(rib, (b - a, 0.14, 2.4), ((a + b) / 2, y0 + 0.1, z0))
    k.box(dark, (b - a - 2, 0.5, 1.1), ((a + b) / 2, y0 + 0.6, z0))
    k.box(clad, (4.2, 3.4, 3.6), (a + 1.2, y0 - 0.1, z0))
    for x in (-36, -20, -4, 8):
        for z in (z0 - 1.2, z0 + 1.2):
            k.pipe(steel, [(x, top - 0.2 if z > z0 else 13, z), (x, y0, z)], 0.12, 4)
    # The grey bins past the row, ribbed, the head house at their far end.
    x0, x1, z0b, z1b = 5.5, 38.0, -11.0, 0.6
    k.box(con, (x1 - x0, 18.0, z1b - z0b), ((x0 + x1) / 2, 0, (z0b + z1b) / 2))
    for j in range(14):
        x = mix(x0 + 0.5, x1 - 0.5, j / 13)
        for z in (z0b - 0.15, z1b + 0.15):
            k.box(rib, (0.5, 18.0, 0.35), (x, 0, z))
    k.box(rib, (x1 - x0 + 0.8, 0.5, z1b - z0b + 0.9), ((x0 + x1) / 2, 18.0, (z0b + z1b) / 2))
    k.box(clad, (8.0, 26.4, 12.6), (x1 + 0.6, 0, -4.6))
    k.box(rib, (8.6, 0.5, 13.2), (x1 + 0.6, 26.4, -4.6))
    for y in (8, 14, 20):
        k.box(dark, (0.1, 1.5, 2.2), (x1 + 4.62, y, -4.6))
    # On the water side the belt that brings gravel up from the barges, in a white tube on trestles.
    p, q = Vector((-46, 2.6, -6.2)), Vector((x1 - 2, 19.6, -7.2))
    k.pipe(pale, [tuple(p), tuple(mix(p, q, 0.999))], 1.15, 8, squash=1.0)
    for t in (0.12, 0.27, 0.42, 0.53):
        c = mix(p, q, t)
        for z in (-1.5, 1.5):
            k.pipe(steel, [(c.x, 0, c.z + z * 1.3), (c.x, c.y - 0.7, c.z + z * 0.5)], 0.14, 4)
        k.pipe(steel, [(c.x, c.y * 0.5, c.z - 1.5), (c.x, c.y * 0.5, c.z + 1.5)], 0.09, 4)
    # The batching tower: a clad shaft stepped at the head, a stair in a frame up one side, round steel silos against it.
    k.box(clad, (7.6, 25.0, 7.4), (0.2, 0, 29.4))
    k.box(rib, (8.0, 0.4, 7.8), (0.2, 25.0, 29.4))
    k.box(clad, (5.4, 4.4, 5.4), (0.6, 25.4, 29.2))
    k.box(rib, (5.8, 0.3, 5.8), (0.6, 29.8, 29.2))
    for y in (3.6, 9, 14.4, 19.8):
        k.box(rib, (7.75, 0.35, 7.55), (0.2, y, 29.4))
    for y in (5.4, 16.2, 26.4):
        k.box(dark, (0.08, 1.6, 1.2), (0.2 + (3.86 if y < 25 else 3.16), y, 29.4))
    for i, (x, z, r, h) in enumerate(((-6.6, 32.4, 2.3, 24.5), (-6.6, 27.6, 2.3, 24.5), (-11.4, 30.0, 2.3, 21.0))):
        k.turned(pale, [(0.5, 4.2), (r, 7.2), (r, h), (r * 0.4, h + 1.0), (0, h + 1.0)], 18, (x, 0, z))
        for y in (12, 17):
            k.turned(rib, [(r + 0.06, y), (r + 0.06, y + 0.2)], 18, (x, 0, z))
        for a in range(4):
            t = TAU * (a + 0.5) / 4
            k.box(steel, (0.3, 7.6, 0.3), (x + math.cos(t) * r * 0.95, 0, z + math.sin(t) * r * 0.95))
    for x, z in ((-2.8, 34.6), (0.2, 34.6), (-2.8, 37.2), (0.2, 37.2)):
        k.box(steel, (0.16, 25.0, 0.16), (x, 0, z))
    for j in range(9):
        y = 2.7 * j
        k.box(rib, (3.0, 0.08, 1.0), (-1.3, y + 2.7, 33.8 if j % 2 else 37.0))
        k.pipe(rib, [(-2.0 if j % 2 else -0.6, y, 34.2), (-2.0 if j % 2 else -0.6, y + 2.7, 37.0)] if j % 2 == 0 else [(-2.0, y, 37.0), (-2.0, y + 2.7, 34.2)], 0.3, 4, squash=2.0)
    # The belt across from the tower's head to the gallery.
    p, q = (3.0, 26.4, 25.6), (11.0, y0 + 1.0, z0 + 1.2)
    k.pipe(rib, [p, q], 1.0, 4)
    k.box(steel, (0.3, 22.0, 0.3), (7.0, 0, 14.6))
    k.box(steel, (0.3, 22.0, 0.3), (8.6, 0, 15.2))
    # The works' low walls of concrete blocks for sand and gravel.
    sand, grey = mat("cs_sand", 0xB9A684, 0.98), mat("cs_gravel", 0x8B8A86, 0.98)
    for i in range(2):
        x = 26 + i * 8.0
        k.box(con, (0.8, 2.6, 8.0), (x, 0, 20))
        k.turned((sand, grey)[i], [(3.5, 0.0), (1.6, 1.5), (0.0, 2.3)], 14, (x + 4.0, 0, 20.4))
    k.box(con, (0.8, 2.6, 8.0), (42, 0, 20))
    k.box(con, (16.8, 2.6, 0.8), (34, 0, 24.4))
    # The wharf the bins stand on, out over the water on piles.
    k.box(con, (94.0, 0.7, 13.2), (-1.0, -0.68, -6.2))
    k.box(rib, (94.4, 0.35, 0.4), (-1.0, 0.02, -12.7))
    for j in range(24):
        for z in (-12.2, -7.5):
            k.pipe(dark, [(-46.5 + j * 4, -8.0, z), (-46.5 + j * 4, -0.6, z)], 0.28, 6, caps=False)
    return k.node("cement-silos", 8.0, 0.5, 12)


BUILD = {f.__name__.replace("_", "-"): f for f in (public_library, sun_tower, marine_building, dominion_building, vancouver_house, planetarium, bloedel_conservatory, rogers_arena, convention_centre, burrard_bridge, capilano_bridge, cement_silos)}
BUILD["vancouver-city-hall"] = city_hall

if __name__ == "__main__":
    out, *ids = sys.argv[1:]
    for i in ids or BUILD:
        reset()
        import lib
        lib._mats.clear()
        export(os.path.join(out, i + ".glb"), [BUILD[i]()])

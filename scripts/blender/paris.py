"""Paris's best-known buildings for City Drive, one file each, which stand wherever a place is built
round them from the open map (src/drive-app/city/icon-places.js says where, and which mapped buildings
each takes the place of).

    ~/bl/bin/python scripts/blender/paris.py OUT_DIR [id ...]
    node scripts/pack-ride-art.mjs --light --to drive/public/cities/kit/icons OUT_DIR/*.glb

Each is worked from its own footprint on the open map (metres, y up, +x along the heading
icon-places.js gives it, +z to the right of that), its known height, and what it's known to look like.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Frame, Kit, around, ease, mix  # noqa: E402
from vancouver import block, glass, oblong, wall  # noqa: E402

SIDES = ((1, 0), (0, 1), (-1, 0), (0, -1))


def disc(F, r, d, s=0.0, y=0.0, n=20):
    return [F(s + math.cos(TAU * i / n) * r, y + math.sin(TAU * i / n) * r, d) for i in range(n)]


def facing(x, z, ax, az):
    """The frame of a wall whose middle is at ( x, z ), facing ( ax, az )."""
    return Frame((x, 0, z), (-az, ax), (ax, az))


def rose(k, F, trim, lit, r, y, d=0.0, spokes=12, n=28, s=0.0):
    """A rose window: a ring, two rounds of petals and the spokes between."""
    k.grid(trim, [disc(F, q, d + e, s, y, n) for q, e in ((r * 1.14, 0), (r * 1.14, 0.55), (r * 0.98, 0.55), (r * 0.98, 0.1))], True, 25)
    k.poly(lit, *disc(F, r, d + 0.12, s, y, n))
    for i in range(spokes):
        a = TAU * i / spokes
        k.pipe(trim, [F(s + math.cos(a) * r * q, y + math.sin(a) * r * q, d + 0.24) for q in (0.2, 0.98)], r * 0.024, 4)
    for q, w in ((0.2, 0.05), (0.56, 0.03)):
        k.grid(trim, [disc(F, r * (q + e), d + f, s, y, 16) for e, f in ((w, 0.12), (w, 0.36), (-w, 0.36), (-w, 0.12))], True, 25)


def pinnacle(k, m, F, s, y, d, w, tall):
    """A buttress's top: a little gabled block and its spike."""
    k.box(m, (w, tall * 0.42, w), (s, y, d), F)
    k.box(m, (w * 1.3, tall * 0.05, w * 1.3), (s, y + tall * 0.4, d), F)
    k.box(m, (w * 0.95, tall * 0.58, w * 0.95), (s, y + tall * 0.42, d), F, 0.04)


def rail(k, m, F, a, b, y, h=1.1, d=0.0, step=0.9):
    """A pierced parapet: uprights between two bars."""
    for q, t in ((y, 0.16), (y + h - 0.18, 0.18)):
        k.box(m, (b - a, t, 0.28), ((a + b) / 2, q, d), F)
    n = max(1, round((b - a) / step))
    for i in range(n + 1):
        k.box(m, (0.16, h - 0.2, 0.16), (mix(a, b, i / n), y + 0.1, d), F)


def statue(k, m, at, tall, turn=0.0, wings=False):
    """Someone standing in stone or bronze, seen from the street."""
    x, y, z = at
    r = tall * 0.13
    k.turned(m, [(r * 1.25, 0), (r * 1.1, tall * 0.3), (r * 0.8, tall * 0.52), (r * 1.15, tall * 0.74), (r * 0.9, tall * 0.82), (r * 0.36, tall * 0.85)], 8, at, (0.75, 1), turn=turn, angle=70)
    k.ball(m, tall * 0.072, (x, y + tall * 0.92, z), (1, 1.15, 1), 8, 6)
    c, s = math.cos(turn), math.sin(turn)
    for e in (-1, 1):
        arm = [(x - s * e * r * 1.1, y + tall * 0.79, z + c * e * r * 1.1), (x - s * e * r * 1.7 + c * r * 0.5, y + tall * 0.6, z + c * e * r * 1.7 + s * r * 0.5)]
        k.pipe(m, arm, tall * 0.035, 5)
        if wings:
            k.add(m, [(x - c * r * 0.8, y + tall * 0.75, z), (x - c * r * 1.8 - s * e * tall * 0.42, y + tall * 1.12, z + c * e * tall * 0.42), (x - c * r * 1.4 - s * e * tall * 0.2, y + tall * 0.5, z + c * e * tall * 0.2)], [(0, 1, 2)], 60)


def temple_front(k, stone, trim, F, w, y, rise, deep, proud=1.0, carving=True):
    """A pediment over a colonnade: the carved triangle and the mouldings up its two slopes."""
    k.poly(stone, F(-w, y, 0), F(w, y, 0), F(0, y + rise, 0))
    k.poly(stone, F(-w, y, -deep), F(w, y, -deep), F(0, y + rise, -deep))
    for e in (-1, 1):
        a, b = (e * (w + proud), y - 0.1), (0, y + rise + proud * 0.35)
        t = 0.9
        k.add(trim, [F(a[0], a[1], proud), F(a[0], a[1] + t, proud), F(b[0], b[1] + t, proud), F(b[0], b[1], proud), F(a[0], a[1], -deep), F(a[0], a[1] + t, -deep), F(b[0], b[1] + t, -deep), F(b[0], b[1], -deep), F(a[0], a[1], 0), F(b[0], b[1], 0)], [(0, 1, 2, 3), (1, 5, 6, 2), (0, 3, 9, 8)], 20)
    if carving:
        # Figures filling the triangle, tallest in the middle.
        rows = []
        for i in range(7):
            v = i / 6
            half = w * 0.82 * (1 - v * 0.94)
            row = []
            for j in range(57):
                q = half * (2 * j / 56 - 1)
                row.append(F(q, y + 0.35 + rise * 0.78 * v, 0.02 if i in (0, 6) or j in (0, 56) else 0.8 * (0.2 + 0.8 * abs(math.sin(q * 1.3 + 0.5 * math.sin(q * 0.45) + 0.35 * math.sin(v * 5))) ** 0.7)))
            rows.append(row)
        k.grid(trim, rows, angle=70)


# ------------------------------------------------------------------ Notre-Dame

def notre_dame():
    # +x is the west front, over its square. Two square towers, three deep doors, the row of kings, the
    # rose, an arcade between the towers; a long nave in flying buttresses, two transepts with a rose
    # each, a round east end, and the oak-and-lead spire over the crossing as it was put back in 2024.
    k = Kit()
    stone = mat("stone", 0xD2C6AC, 0.9)
    trim = mat("carved", 0xD9CEB6, 0.9)
    dark = glass(0x2F3A46)
    lit = mat("nd_rose", 0x4A5A8C, 0.35, 0.1)
    lead = mat("nd_lead", 0x8C949A, 0.7, 0.15)
    door = mat("nd_door", 0x5B3426, 0.8)
    green = mat("copper", 0x6F9583, 0.65, 0.1)
    zc = -0.8

    def lancet(F, s, half, y0, spring, y1, s0, s1, foot, deep=0.6, hood=(0.2, 0.15), back=dark, rise=1.6):
        k.arch(stone, F, s0, s1, y0, y1, s, half, spring, foot, deep, 6, hood, back, rise=rise)

    # The west front, a tower's width at each end.
    X = 35.6
    for side in (-1, 1):
        z = zc + side * 13.6
        h = 7.3
        F = facing(X, z, 1, 0)
        # The side doors in their nested arches.
        k.arch(stone, F, -h, h, 0, 14.6, 0, 3.7, 5.6, 0, 0.9, 10, (0.5, 0.25), None, rise=1.62)
        for i in range(3):
            q = 3.7 - i * 0.55
            top = [(-q * math.cos(math.pi * j / 10), 5.6 + q * 1.62 * math.sin(math.pi * j / 10)) for j in range(11)]
            ring = [(-q, 0)] + top + [(q, 0)]
            inner = [(s * (q - 0.55) / q, y if y < 5.6 else 5.6 + (y - 5.6) * (q - 0.55) / q) for s, y in ring]
            k.grid(trim, [[F(s, y, -0.9 - i * 0.6) for s, y in ring], [F(s, y, -0.9 - i * 0.6) for s, y in inner], [F(s, y, -1.5 - i * 0.6) for s, y in inner]], angle=30)
        k.poly(trim, *[F(s, y, -2.7) for s, y in [(-2.1, 4.6)] + [(-2.1 * math.cos(math.pi * j / 8), 5.6 + 2.1 * 1.62 * math.sin(math.pi * j / 8)) for j in range(9)] + [(2.1, 4.6)]])
        k.poly(door, F(-2.1, 0, -2.6), F(2.1, 0, -2.6), F(2.1, 4.7, -2.6), F(-2.1, 4.7, -2.6))
        k.box(trim, (0.5, 4.8, 0.5), (0, 0, -2.4), F)
        # The buttresses either side, up to the towers' foot.
        for e in (-h, h):
            k.box(stone, (2.1, 45.0, 1.9), (e * 0.93, 0, 0.35), F, 0.94)
        # Twin lancets beside the rose.
        k.poly(stone, F(-h, 14.6), F(h, 14.6), F(h, 21), F(-h, 21))
        for s in (-2.1, 2.1):
            lancet(F, s, 1.35, 21, 27.2, 34.4, min(0, s * 4), max(0, s * 4), 22.2, 0.9, (0.3, 0.25))
        k.grid(trim, [disc(F, r, d, 0, 31.6, 14) for r, d in ((1.35, 0), (1.35, 0.3), (1.05, 0.3), (1.05, 0.05))], True, 25)
        k.poly(dark, *disc(F, 1.05, 0.06, 0, 31.6, 14))
        k.poly(stone, F(-h, 34.4), F(h, 34.4), F(h, 45), F(-h, 45))
        # The outer sides and the back of the tower's foot.
        for ax, az, half in ((0, side, 8.6), (-1, 0, h)):
            G = facing(X - 8.6 + ax * 8.6, z + az * h, ax, az)
            lancet(G, 0, 1.5, 0, 33, 45, -half, half, 24, 0.7)
            for e in (-half, half):
                k.box(stone, (2.0, 45, 1.8), (e * 0.93, 0, 0.4), G, 0.92)
        # The tower: paired openings on each side, louvres in them, and a pierced parapet.
        cx, half = X - 8.0, 6.7
        for ax, az in SIDES:
            G = facing(cx + ax * half, z + az * half, ax, az)
            for s in (-2.45, 2.45):
                k.arch(stone, G, min(0, s * half / 2.45), max(0, s * half / 2.45), 45, 66, s, 1.45, 58.6, 47, 1.3, 6, (0.35, 0.3), mat("nd_louvre", 0x4B4A45, 0.9), rise=1.7)
                for j in range(6):
                    k.box(lead, (2.7, 0.16, 0.7), (s, 48.6 + j * 1.9, -0.9), G)
            for e in (-half, half):
                k.box(stone, (1.7, 21.4, 1.5), (e * 0.94, 45, 0.3), G, 0.94)
                for j in range(5):
                    k.box(trim, (0.5, 0.7, 0.7), (e * 0.94, 49 + j * 3.4, 1.15), G, 0.4)
            k.box(trim, (0.5, 18, 0.4), (0, 46, 0.2), G)
            k.cornice(trim, G, -half - 0.6, half + 0.6, [(0, 65.4), (0.6, 66.0), (0.6, 66.9), (0, 67.0)], False)
            rail(k, trim, G, -half - 0.4, half + 0.4, 67.0, 1.9, 0.4, 1.0)
        k.poly(lead, *[(cx + x, 67.0, z + q) for x, q in ((half, half), (-half, half), (-half, -half), (half, -half))])
    # Between the towers: the great door and the rose.
    F = facing(X, zc, 1, 0)
    k.arch(stone, F, -6.3, 6.3, 0, 14.6, 0, 4.3, 5.9, 0, 0.9, 12, (0.6, 0.3), None, rise=1.6)
    for i in range(3):
        q = 4.3 - i * 0.6
        top = [(-q * math.cos(math.pi * j / 12), 5.9 + q * 1.6 * math.sin(math.pi * j / 12)) for j in range(13)]
        ring = [(-q, 0)] + top + [(q, 0)]
        inner = [(s * (q - 0.6) / q, y if y < 5.9 else 5.9 + (y - 5.9) * (q - 0.6) / q) for s, y in ring]
        k.grid(trim, [[F(s, y, -0.9 - i * 0.6) for s, y in ring], [F(s, y, -0.9 - i * 0.6) for s, y in inner], [F(s, y, -1.5 - i * 0.6) for s, y in inner]], angle=30)
    k.poly(trim, *[F(s, y, -2.7) for s, y in [(-2.5, 4.8)] + [(-2.5 * math.cos(math.pi * j / 10), 5.9 + 2.5 * 1.6 * math.sin(math.pi * j / 10)) for j in range(11)] + [(2.5, 4.8)]])
    k.poly(door, F(-2.5, 0, -2.6), F(2.5, 0, -2.6), F(2.5, 5, -2.6), F(-2.5, 5, -2.6))
    k.box(trim, (0.55, 5, 0.5), (0, 0, -2.4), F)
    k.poly(stone, F(-6.3, 14.6), F(6.3, 14.6), F(6.3, 45), F(-6.3, 45))
    rose(k, F, trim, lit, 5.1, 27.8, 0.0, 24, 36)
    # The kings in their arcade right across, the walk over them, the tall open arcade, the parapet.
    w = 20.9
    k.box(trim, (2 * w, 0.7, 1.7), (0, 14.4, 0.9), F)
    for i in range(29):
        s = mix(-w + 0.7, w - 0.7, i / 28)
        k.column(trim, F, s, 1.35, 15.1, 19.0, 0.14, 5, False)
        if i < 28:
            statue(k, trim, F(s + 0.7, 15.1, 0.75), 3.4)
    k.box(trim, (2 * w, 0.9, 1.9), (0, 19.0, 0.9), F)
    rail(k, trim, F, -w, w, 19.9, 1.2, 1.6, 1.1)
    k.box(trim, (2 * w, 0.8, 1.5), (0, 34.0, 0.8), F)
    n = 38
    for i in range(n + 1):
        s = mix(-w, w, i / n)
        k.column(trim, F, s, 1.2, 34.8, 41.2, 0.13, 5, False, 0.95)
        if i < n:
            m = (mix(-w, w, (i + 0.5) / n))
            g = w / n
            k.add(trim, [F(m - g, 41.2, 1.2), F(m, 42.9, 1.2), F(m + g, 41.2, 1.2), F(m + g, 43.2, 1.2), F(m - g, 43.2, 1.2)], [(0, 1, 4), (1, 2, 3), (1, 3, 4)], 20)
    k.box(trim, (2 * w + 1.4, 0.9, 2.2), (0, 43.2, 0.7), F)
    rail(k, trim, F, -w - 0.5, w + 0.5, 44.1, 1.5, 1.6, 1.0)
    k.poly(lead, F(-7, 44.1, 0.6), F(7, 44.1, 0.6), F(7, 44.1, -16), F(-7, 44.1, -16))
    k.poly(stone, facing(X - 16, zc, -1, 0)(-7, 33), facing(X - 16, zc, -1, 0)(7, 33), facing(X - 16, zc, -1, 0)(7, 44.1), facing(X - 16, zc, -1, 0)(-7, 44.1))

    # The nave and the choir: chapels low down, a gallery behind them, tall windows over both.
    lead_ridge, eaves = 43.2, 32.6

    def bays(x0, x1, n):
        for side in (-1, 1):
            L, M, U = (facing((x0 + x1) / 2, zc + side * o, 0, side) for o in (23.2, 14.2, 7.1))
            h = (x1 - x0) / 2
            g = 2 * h / n
            for i in range(n):
                a = -h + i * g
                lancet(L, a + g / 2, g * 0.3, 0, 6.0, 11.0, a, a + g, 2.4)
                lancet(M, a + g / 2, 0.95, 9, 16.4, 20.2, a, a + g, 13.6, 0.4)
                lancet(U, a + g / 2, 1.55, 19, 27.4, eaves, a, a + g, 21.6, 0.5)
                # (Over each chapel window its own small gable.)
                k.add(trim, [L(a + 0.4, 10.2, 0.25), L(a + g - 0.4, 10.2, 0.25), L(a + g / 2, 13.6, 0.25)], [(0, 1, 2)], 20)
            for i in range(n + 1):
                q = -h + i * g
                k.box(stone, (1.25, 19.5, 3.0), (q, 0, -0.4), L, 0.86)
                pinnacle(k, trim, L, q, 19.4, -0.5, 1.15, 9.5)
                # The flying buttress, in one long reach over the gallery to the high wall.
                arc = [(q, mix(19.0, 28.2, ease(t) * 0.35 + t * 0.65), mix(-1.6, -15.9, t)) for t in (0, 0.25, 0.5, 0.75, 1)]
                for e in (-0.36, 0.36):
                    k.grid(stone, [[L(q + e, y - 1.1 + 0.9 * abs(2 * t - 1) * 0.4, d) for (_, y, d), t in zip(arc, (0, 0.25, 0.5, 0.75, 1))], [L(q + e, y + 0.55, d) for _, y, d in arc]], angle=40)
                k.grid(stone, [[L(q + e, y + 0.55, d) for _, y, d in arc] for e in (-0.36, 0.36)], angle=40)
                k.grid(stone, [[L(q + e, y - 1.1 + 0.9 * abs(2 * t - 1) * 0.4, d) for (_, y, d), t in zip(arc, (0, 0.25, 0.5, 0.75, 1))] for e in (-0.36, 0.36)], angle=40)
                k.box(stone, (0.85, 14, 0.8), (q, 19, 0.3), U, 0.9)
            k.cornice(trim, L, -h, h, [(0, 10.8), (0.4, 11.0), (0.4, 11.9), (-0.2, 11.9)], False)
            k.poly(lead, L(-h, 11.2, -0.3), L(h, 11.2, -0.3), M(h, 13.2, 0), M(-h, 13.2, 0))
            k.cornice(trim, M, -h, h, [(0, 19.8), (0.35, 20.0), (0.35, 20.9), (-0.2, 20.9)], False)
            k.poly(lead, M(-h, 20.2, -0.2), M(h, 20.2, -0.2), U(h, 21.6, 0), U(-h, 21.6, 0))
            k.cornice(trim, U, -h, h, [(0, eaves - 0.6), (0.6, eaves - 0.2), (0.6, eaves + 0.5), (0, eaves + 0.6)], False)
            rail(k, trim, U, -h, h, eaves + 0.6, 1.0, 0.45, 1.3)

    bays(-27.5, 18.6, 7)
    bays(-69, -43.5, 4)
    k.grid(lead, [[(x, eaves, zc - 7.5), (x, lead_ridge, zc), (x, eaves, zc + 7.5)] for x in (19.6, -70)], angle=15)
    for i in range(23):
        k.box(trim, (0.22, 0.9, 0.22), (19 - i * 4, lead_ridge, zc))
    # The transepts: a rose over a row of tall lights, a gable with a smaller rose, spikes either side.
    for side in (-1, 1):
        F = facing(-35.4, zc + side * 25.2, 0, side)
        k.arch(stone, F, -8.0, 8.0, 0, 13, 0, 2.6, 5.2, 0, 1.6, 10, (0.6, 0.4), door, rise=1.6)
        k.add(trim, [F(-4.4, 8.4, 0.5), F(4.4, 8.4, 0.5), F(0, 16.2, 0.5)], [(0, 1, 2)], 20)
        k.poly(stone, F(-8.0, 13), F(8.0, 13), F(8.0, 34), F(-8.0, 34))
        for i in range(8):
            s = mix(-5.6, 5.6, i / 7)
            k.poly(dark, F(s - 0.6, 14.2, 0.06), F(s + 0.6, 14.2, 0.06), F(s + 0.6, 17.6, 0.06), F(s, 18.8, 0.06), F(s - 0.6, 17.6, 0.06))
        rose(k, F, trim, lit, 6.3, 26.0, 0.0, 24, 36)
        k.poly(stone, F(-7.4, 34, -0.8), F(7.4, 34, -0.8), F(0, 44.6, -0.8))
        for e in (-1, 1):
            k.add(trim, [F(e * 7.6, 33.6, -0.4), F(e * 7.6, 34.6, -0.4), F(0, 45.6, -0.4), F(0, 44.4, -0.4), F(e * 7.6, 34.6, -1.6), F(0, 45.6, -1.6)], [(0, 1, 2, 3), (1, 4, 5, 2)], 20)
            k.box(stone, (2.4, 34, 2.6), (e * 8.2, 0, -0.4), F, 0.86)
            pinnacle(k, trim, F, e * 7.9, 33.8, -0.7, 1.9, 12)
            G = facing(-35.4 + e * 7.7, zc + side * 16.4, e, 0)
            k.poly(stone, G(-9, 0), G(9, 0), G(9, eaves), G(-9, eaves))
            lancet(G, 0, 1.6, 20.9, 27.4, eaves, -8, 8, 22, 0.4)
        rose(k, facing(-35.4, zc + side * 24.4, 0, side), trim, dark, 1.9, 38.0, 0.05, 6, 14)
        k.box(trim, (15, 0.7, 1.1), (0, 33.6, 0.3), F)
        k.grid(lead, [[(-35.4 - 7.9, eaves, z), (-35.4, lead_ridge, z), (-35.4 + 7.9, eaves, z)] for z in (zc, zc + side * 24.4)], angle=15)
    # The east end, its buttresses springing out like oars.
    cx = -69.0
    m = 7
    for r, y0, y1, half, spring, foot, tall in ((23.2, 0, 11.0, 0.28, 6.0, 2.4, 11.9), (14.2, 9, 20.2, 0.17, 16.4, 13.6, 20.9), (7.1, 19, eaves, 0.33, 27.4, 21.0, eaves + 0.6)):
        for i in range(m):
            a0, a1 = math.pi / 2 + math.pi * i / m, math.pi / 2 + math.pi * (i + 1) / m
            p, q = ((cx + math.cos(a) * r, zc + math.sin(a) * r) for a in (a0, a1))
            F, h = wall(p, q, (cx, zc))
            parts = 2 if r > 20 else 1
            for j in range(parts):
                a, b = mix(-h, h, j / parts), mix(-h, h, (j + 1) / parts)
                lancet(F, (a + b) / 2, (b - a) * half, y0, spring, y1, a, b, foot, 0.4)
            k.cornice(trim, F, -h - 0.2, h + 0.2, [(0, y1 - 0.4), (0.4, y1 - 0.1), (0.4, tall), (-0.2, tall)], False)
    for r0, y0, r1, y1 in ((22.9, 11.2, 14.2, 13.2), (14.0, 20.2, 7.1, 21.6)):
        k.grid(lead, [[(cx + math.cos(math.pi / 2 + math.pi * i / m) * r, y, zc + math.sin(math.pi / 2 + math.pi * i / m) * r) for i in range(m + 1)] for r, y in ((r0, y0), (r1, y1))], angle=15)
    k.grid(lead, [[(cx + math.cos(math.pi / 2 + math.pi * i / m) * 7.5, eaves, zc + math.sin(math.pi / 2 + math.pi * i / m) * 7.5) for i in range(m + 1)], [(cx, lead_ridge, zc)] * (m + 1)], angle=15)
    for i in range(m + 1):
        a = math.pi / 2 + math.pi * i / m
        L = around(a, 23.2, 0, cx, zc)
        k.box(stone, (1.25, 19.5, 3.0), (0, 0, -0.4), L, 0.86)
        pinnacle(k, trim, L, 0, 19.4, -0.5, 1.15, 9.5)
        arc = [(mix(19.0, 28.2, t * 0.65 + ease(t) * 0.35), mix(-1.6, -15.9, t), t) for t in (0, 0.25, 0.5, 0.75, 1)]
        for e in (-0.36, 0.36):
            k.grid(stone, [[L(e, y - 1.1 + 0.36 * abs(2 * t - 1), d) for y, d, t in arc], [L(e, y + 0.55, d) for y, d, t in arc]], angle=40)
        for f in (lambda y, t: y + 0.55, lambda y, t: y - 1.1 + 0.36 * abs(2 * t - 1)):
            k.grid(stone, [[L(e, f(y, t), d) for y, d, t in arc] for e in (-0.36, 0.36)], angle=40)
    # The spire: two open storeys, then the needle in its hooks, the twelve green apostles at its foot.
    at = (-35.4, 0, zc)
    k.turned(lead, [(3.6, 38), (3.6, 46.5), (3.9, 46.8), (3.9, 47.4), (3.0, 47.5)], 8, at, turn=TAU / 16)
    for y0, y1, r in ((47.4, 54.0, 2.7), (54.8, 61.2, 2.2)):
        for i in range(8):
            F = around(TAU * i / 8, r * 0.924, 0, at[0], at[2])
            w = math.tan(math.pi / 8) * r * 0.924
            k.arch(lead, F, -w, w, y0, y1, 0, w * 0.66, y1 - 2.6, y0 + 0.4, 0.25, 6, None, dark, rise=1.6)
            k.add(lead, [F(-w, y1, 0.2), F(w, y1, 0.2), F(0, y1 + 2.4, 0.05)], [(0, 1, 2)], 20)
            G = around(TAU * (i + 0.5) / 8, r + 0.15, 0, at[0], at[2])
            pinnacle(k, lead, G, 0, y0, 0.1, 0.34, y1 - y0 + 3.4)
        k.turned(lead, [(r + 0.1, y1 - 0.1), (r + 0.4, y1 + 0.2), (r + 0.4, y1 + 0.7), (r - 0.4, y1 + 0.8)], 8, at, turn=TAU / 16)
    k.turned(lead, [(2.0, 61.6), (1.55, 67), (0.9, 78), (0.3, 89), (0.12, 92)], 8, at, turn=TAU / 16)
    for i in range(8):
        a = TAU * (i + 0.5) / 8
        for j in range(12):
            y = 63 + j * 2.3
            r = mix(1.95, 0.35, (y - 61.6) / 27)
            k.box(lead, (0.24, 0.4, 0.4), (0, y, 0.12), around(a, r, 0, at[0], at[2]), 0.3)
    k.ball(mat("nd_gold", 0xE0B64C, 0.3, 0.7), 0.42, (at[0], 92.6, at[2]), segs=8, rings=6)
    k.box(lead, (0.16, 3.2, 0.16), (at[0], 92.6, at[2]))
    k.box(lead, (0.16, 0.16, 1.5), (at[0], 94.6, at[2]))
    for ax, az in ((1, 1), (1, -1), (-1, 1), (-1, -1)):
        for j in range(3):
            q = 4.2 + j * 1.5
            y = mix(eaves, lead_ridge, 1 - q / 7.7) + 0.6
            statue(k, green, (at[0] + ax * q, y + 0.6, at[2] + az * q), 3.2, math.atan2(az, ax))
            k.box(lead, (1.0, 1.4, 1.0), (at[0] + ax * q, y - 0.8, at[2] + az * q))
    return k.node("notre-dame", 7.0, 0.42, 14)


# ------------------------------------------------------------------ the Sacré-Cœur

def sacre_coeur():
    # +x is the front, looking down over the city from the hill: a three-arched porch with a bronze rider
    # at each end, Christ in a niche over it, the tall white dome among four small ones, and the bell
    # tower behind. Its travertine whitens in the rain.
    k = Kit()
    stone = mat("sc_white", 0xEDEAE0, 0.85)
    trim = mat("carved", 0xF1EEE6, 0.85)
    dark = glass(0x3B444C)
    green = mat("copper", 0x5E8F78, 0.65, 0.1)
    slate = mat("sc_roof", 0xD9D6CC, 0.85)

    def drum(x, z, r, y0, y1, n, spring, foot, back=dark, thick=0.6):
        for i in range(n):
            F = around(TAU * (i + 0.5) / n, r, 0, x, z)
            w = math.tan(math.pi / n) * r
            k.arch(stone, F, -w, w, y0, y1, 0, w * 0.56, spring, foot, thick, 6, (w * 0.12, 0.12), back)
            k.column(trim, around(TAU * i / n, r / math.cos(math.pi / n) + 0.15, 0, x, z), 0, 0, y0, y1, max(0.16, w * 0.14), 6)

    def dome(x, z, r, y0, tall, n=32, ribs=16, lantern=1.0):
        # Egg-shaped, in rings of scales, with ribs up it.
        rows = []
        for i in range(13):
            t = i / 12
            rows.append((r * math.sqrt(max(0.0, 1 - t ** 2.15)) if t < 1 else 0.12 * r, y0 + tall * t))
        k.turned(stone, [(q if q > r * 0.16 else r * 0.16, y) for q, y in rows], n, (x, 0, z), angle=50)
        for i in range(ribs):
            a = TAU * i / ribs
            k.pipe(trim, [(x + math.cos(a) * (q + 0.02), y, z + math.sin(a) * (q + 0.02)) for q, y in rows[:-1]], r * 0.022, 4)
        for i in range(1, 9):
            q, y = rows[i]
            k.turned(trim, [(q + 0.02, y - 0.05 * r * 0.3), (q + r * 0.02, y), (q - 0.02, y + 0.05 * r * 0.3)], n, (x, 0, z), angle=20)
        if lantern:
            u = lantern
            y = y0 + tall
            k.turned(trim, [(0.3 * r, y - tall * 0.045), (0.33 * r, y - tall * 0.03), (0.33 * r, y), (0.24 * r, y + 0.02)], 16, (x, 0, z))
            m = 8
            for i in range(m):
                k.column(trim, around(TAU * i / m, 0.24 * r, 0, x, z), 0, 0, y, y + 4.2 * u, 0.16 * u + 0.06, 6)
            k.turned(dark, [(0.15 * r, y), (0.15 * r, y + 4.2 * u)], 8, (x, 0, z))
            k.turned(stone, [(0.28 * r, y + 4.1 * u), (0.31 * r, y + 4.4 * u), (0.27 * r, y + 4.8 * u), (0.2 * r, y + 6.2 * u), (0.1 * r, y + 7.4 * u), (0.03 * r, y + 8.0 * u)], 16, (x, 0, z))
            k.box(trim, (0.14 * u, 2.4 * u, 0.14 * u), (x, y + 7.9 * u, z))
            k.box(trim, (0.14 * u, 0.14 * u, 1.2 * u), (x, y + 9.4 * u, z))

    # The body: a cross with its corners filled in, round chapels at the back.
    def side(F, h, y1, n, spring, foot, half=0.3, y0=0.0):
        g = 2 * h / n
        for i in range(n):
            a = -h + i * g
            k.arch(stone, F, a, a + g, y0, y1, a + g / 2, g * half, spring, foot, 0.7, 8, (0.35, 0.25), dark)
        for i in range(n + 1):
            k.box(trim, (0.9, y1 - y0, 0.7), (-h + i * g, y0, 0.2), F, 0.95)
        k.cornice(trim, F, -h - 0.4, h + 0.4, [(0, y1 - 1.0), (0.5, y1 - 0.6), (0.5, y1 + 0.3), (-0.3, y1 + 0.3)], False)

    X0, X1, Z = -20.0, 25.0, 23.0
    for s in (-1, 1):
        side(facing((X0 + X1) / 2, s * Z, 0, s), (X1 - X0) / 2, 17.0, 6, 10.4, 4.5)
        k.poly(slate, (X0, 17, s * Z), (X1, 17, s * Z), (X1, 17, s * 10), (X0, 17, s * 10))
    side(facing(X1, 0, 1, 0), Z, 17.0, 5, 10.4, 5)
    side(facing(X0, 0, -1, 0), Z, 17.0, 4, 10.4, 5)
    # The cross's arms, gabled, a great arch at each end.
    for ax, az, reach in ((1, 0, 29.0), (0, 1, 24.0), (0, -1, 24.0), (-1, 0, 27.0)):
        F = facing(ax * reach, az * reach, ax, az)
        h = 10.0
        k.arch(stone, F, -h, h, 0 if az else 16, 29.0, 0, 4.4, 21.2, 17.8, 1.2, 12, (0.8, 0.5), dark)
        k.poly(stone, F(-h, 29), F(h, 29), F(0, 34.6))
        for e in (-1, 1):
            k.add(trim, [F(e * (h + 0.4), 28.6, 0.5), F(e * (h + 0.4), 29.8, 0.5), F(0, 35.8, 0.5), F(0, 34.6, 0.5), F(e * (h + 0.4), 29.8, -1.2), F(0, 35.8, -1.2)], [(0, 1, 2, 3), (1, 4, 5, 2)], 20)
            G = facing(ax * reach * 0.5 - az * e * h, az * reach * 0.5 + ax * e * h, -az * e, ax * e)
            k.poly(stone, G(-reach / 2, 16), G(reach / 2, 16), G(reach / 2, 29), G(-reach / 2, 29))
        k.grid(slate, [[F(-h - 0.2, 29, d), F(0, 35, d), F(h + 0.2, 29, d)] for d in (-0.4, -reach)], angle=15)
        k.box(trim, (1.6, 1.2, 1.2), (0, 35.4, -0.4), F)
    # The chapels round the back.
    for i in range(7):
        a = math.pi / 2 + math.pi * (i + 0.5) / 7
        x, z = X0 + math.cos(a) * 21.0, math.sin(a) * 18.5
        k.turned(stone, [(4.3, 0), (4.3, 11.0), (4.7, 11.3), (4.7, 12.0), (4.2, 12.1), (3.4, 14.2), (1.9, 16.0), (0.1, 16.8)], 14, (x, 0, z))
        for j in range(3):
            F = around(a + (j - 1) * 0.8, 4.5, 0, x, z)
            k.arch(trim, F, -1.0, 1.0, 3.2, 9.6, 0, 0.62, 7.6, 3.6, 0.15, 6, None, dark)
    k.turned(stone, [(18.0, 0), (18.0, 17.5), (18.5, 17.8), (18.5, 18.6), (12, 21.5), (11.0, 21.6), (11.0, 28.0), (11.5, 28.4), (11.5, 29.0), (0.2, 34.0)], 28, (X0, 0, 0), a0=math.pi / 2, a1=math.pi * 1.5)
    for i in range(9):
        F = around(math.pi / 2 + math.pi * (i + 0.5) / 9, 11.3, 0, X0, 0)
        k.arch(trim, F, -1.6, 1.6, 21.8, 28.0, 0, 0.9, 25.6, 22.6, 0.2, 6, None, dark)
    # The porch: three arches under a terrace, the riders on it, Christ in the niche above.
    F = facing(36.0, 0, 1, 0)
    for s in (-1, 0, 1):
        k.arch(stone, F, s * 7.0 - 3.5, s * 7.0 + 3.5, 0, 11.6, s * 7.0, 2.35, 6.6, 0, 7.0, 12, (0.5, 0.35), None)
        k.poly(mat("sc_door", 0x6A4A32, 0.6, 0.3), facing(29.1, 0, 1, 0)(s * 7 - 1.7, 0.2), facing(29.1, 0, 1, 0)(s * 7 + 1.7, 0.2), facing(29.1, 0, 1, 0)(s * 7 + 1.7, 6), facing(29.1, 0, 1, 0)(s * 7 - 1.7, 6))
    for s in (-10.5, -3.5, 3.5, 10.5):
        k.column(trim, F, s, 0.5, 0.4, 7.0, 0.42, 8)
    for e in (-1, 1):
        G = facing(32.5, e * 10.5, 0, e)
        k.arch(stone, G, -3.5, 3.5, 0, 11.6, 0, 2.0, 6.6, 0.8, 0.8, 10, (0.4, 0.3), dark)
    k.cornice(trim, F, -11.2, 11.2, [(0, 10.8), (0.6, 11.3), (0.6, 12.2), (-0.3, 12.2)], True)
    k.poly(slate, F(-10.5, 12.0, 0), F(10.5, 12.0, 0), F(10.5, 12.0, -8), F(-10.5, 12.0, -8))
    rail(k, trim, F, -10.8, 10.8, 12.2, 1.1, 0.3, 0.9)
    for e in (-1, 1):
        x, z = 33.6, e * 8.6
        k.box(stone, (4.4, 2.0, 2.0), (x, 12, z))
        # A horse on its plinth, its rider with a sword or a banner held up.
        k.ball(green, 1.0, (x, 16.2, z), (1.7, 0.85, 0.72), 10, 8)
        for lx in (-1.2, 1.2):
            for lz in (-0.35, 0.35):
                k.pipe(green, [(x + lx, 15.9, z + lz), (x + lx * 1.08, 14.0, z + lz)], 0.17, 5)
        k.pipe(green, [(x + 1.3, 16.5, z), (x + 2.0, 17.7, z), (x + 2.7, 17.6, z)], [0.5, 0.36, 0.2], 6)
        k.pipe(green, [(x - 1.6, 16.4, z), (x - 2.1, 15.6, z), (x - 2.1, 14.6, z)], 0.16, 5)
        statue(k, green, (x, 16.2, z), 3.0)
        k.pipe(green, [(x + 0.4, 18.2, z + e * 0.5), (x + 0.9, 21.4, z + e * 0.6)], 0.06, 4)
    F = facing(29.3, 0, 1, 0)
    k.box(stone, (6.4, 8.8, 1.2), (0, 28.6, 0), F)
    k.poly(stone, F(-3.4, 37.4, 0.6), F(3.4, 37.4, 0.6), F(0, 40.0, 0.6))
    k.box(dark, (3.2, 6.0, 0.1), (0, 29.8, 0.6), F)
    statue(k, trim, (30.2, 29.8, 0), 5.0)
    for i in range(7):
        k.box(stone, (0.8, 0.28, 24 + i * 0.9), (36.8 + i * 0.75, max(0, 1.7 - i * 0.28), 0))
    # The four small domes and the great one.
    for x in (15.5, -12.0):
        for z in (-14.0, 14.0):
            k.turned(stone, [(6.2, 16.5), (6.2, 26.0), (6.6, 26.4), (6.6, 27.2), (5.0, 27.4)], 8, (x, 0, z), turn=TAU / 16)
            drum(x, z, 4.4, 27.2, 33.6, 12, 31.0, 28.0)
            k.turned(trim, [(4.7, 33.4), (5.1, 33.7), (5.1, 34.3), (4.3, 34.5)], 24, (x, 0, z))
            dome(x, z, 4.4, 34.4, 9.0, 24, 12, 0.42)
    c = (1.5, 0, 0)
    k.box(stone, (22.0, 9.0, 22.0), (1.5, 29.5, 0))
    k.turned(stone, [(11.4, 29), (11.4, 35.6), (12.4, 36.4), (12.4, 40.0), (12.9, 40.3), (12.9, 41.0), (10.2, 41.1)], 32, c)
    drum(1.5, 0, 10.2, 41.0, 51.0, 20, 47.2, 42.4)
    k.turned(trim, [(10.6, 50.8), (11.6, 51.4), (11.6, 52.2), (9.9, 52.4), (9.9, 54.4), (10.3, 54.6), (10.3, 55.0), (9.8, 55.1)], 40, c)
    for i in range(20):
        k.box(dark, (0.9, 1.3, 0.1), (0, 52.8, 0), around(TAU * (i + 0.5) / 20, 9.95, 0, 1.5, 0))
    dome(1.5, 0, 9.9, 55.0, 19.0, 40, 20, 1.0)
    # The bell tower.
    tx, half = -53.0, 5.6
    for ax, az in SIDES:
        F = facing(tx + ax * half, az * half, ax, az)
        for a, b, spring, foot, n in ((0, 20, 14, 5, 1), (20, 42, 36, 23, 2)):
            for i in range(n):
                p, q = mix(-half, half, i / n), mix(-half, half, (i + 1) / n)
                k.arch(stone, F, p, q, a, b, (p + q) / 2, 1.3, spring, foot, 0.8, 8, (0.35, 0.25), dark)
            k.cornice(trim, F, -half - 0.4, half + 0.4, [(0, b - 0.8), (0.5, b - 0.4), (0.5, b + 0.3), (0, b + 0.4)], False)
        for i in range(3):
            p, q = mix(-half, half, i / 3), mix(-half, half, (i + 1) / 3)
            k.arch(stone, F, p, q, 42, 60, (p + q) / 2, 1.15, 54.6, 44.2, 1.0, 8, (0.3, 0.3), mat("sc_louvre", 0x5A5650, 0.9))
            k.column(trim, F, (p + q) / 2 - 1.5, 0.35, 44, 55, 0.26, 6)
            k.column(trim, F, (p + q) / 2 + 1.5, 0.35, 44, 55, 0.26, 6)
        for e in (-half, half):
            k.box(trim, (1.3, 60, 0.7), (e * 0.93, 0, 0.2), F, 0.96)
        k.cornice(trim, F, -half - 0.6, half + 0.6, [(0, 59.4), (0.8, 60.2), (0.8, 61.2), (0, 61.3)], False)
        k.poly(stone, F(-half * 0.6, 61, -0.6), F(half * 0.6, 61, -0.6), F(half * 0.6, 63.6, -0.6), F(0, 65.6, -0.6), F(-half * 0.6, 63.6, -0.6))
    dome(tx, 0, 4.6, 61.2, 13.4, 24, 8, 0.72)
    return k.node("sacre-coeur", 7.0, 0.5, 14)


# ------------------------------------------------------------------ the Opéra Garnier

def opera_garnier():
    # +x is the front, down the Avenue de l'Opéra: arches at the street, a loggia of paired columns over
    # them, a gilded group at each end of the roof, the low green dome, and the stage's great gable with
    # Apollo on top of it.
    k = Kit()
    stone = mat("stone", 0xD9CBB0, 0.88)
    trim = mat("carved", 0xE3D7BF, 0.88)
    dark = glass(0x39424A)
    green = mat("copper", 0x7FAE9A, 0.65, 0.1)
    gold = mat("og_gold", 0xE2B548, 0.3, 0.7)
    rose_ = mat("og_marble", 0xB9857A, 0.6)
    lead = mat("og_roof", 0x9AA3A4, 0.75, 0.1)
    bronze = mat("og_bronze", 0x4A5B50, 0.55, 0.4)

    def front(F, h, n, H=21.0, ground=8.2, upper=17.6, half=0.26):
        # Rusticated arches below, tall windows with columns between above, a balustrade.
        g = 2 * h / n
        for i in range(n):
            a = -h + i * g
            k.arch(stone, F, a, a + g, 0, ground, a + g / 2, g * half, ground - 1.4 - g * half, 0.9, 0.7, 8, (0.35, 0.2), dark)
            k.arch(stone, F, a, a + g, ground, upper, a + g / 2, g * half * 0.9, upper - 1.5 - g * half, ground + 0.9, 0.6, 8, (0.4, 0.3), dark)
        for i in range(n + 1):
            k.box(trim, (0.95, upper - ground, 0.55), (-h + i * g, ground, 0.2), F, 0.96)
        k.cornice(trim, F, -h, h, [(0, ground - 0.5), (0.5, ground - 0.2), (0.5, ground + 0.5), (0, ground + 0.6)], False)
        k.cornice(trim, F, -h - 0.5, h + 0.5, [(0, upper - 0.2), (0.4, upper), (0.4, upper + 1.0), (1.2, upper + 1.5), (1.2, upper + 2.0), (0, upper + 2.1)], False)
        rail(k, trim, F, -h, h, upper + 2.0, H - upper - 2.0 + 0.2, 0.3, 1.1)

    # The block behind the front, the wings, the offices at the back.
    for s in (-1, 1):
        front(facing(38, s * 31.5, 0, s), 25, 8)
        front(facing(-51, s * 29.5, 0, s), 14, 5)
        k.poly(lead, (63, 19.6, s * 31.5), (13, 19.6, s * 31.5), (13, 19.6, 0), (63, 19.6, 0))
        k.poly(lead, (-37, 19.6, s * 29.5), (-65, 19.6, s * 29.5), (-65, 19.6, 0), (-37, 19.6, 0))
        front(facing(-12, s * 33.0, 0, s), 25, 8)
        k.poly(lead, (13, 19.6, s * 33), (-37, 19.6, s * 33), (-37, 19.6, 0), (13, 19.6, 0))
        # The round pavilions at the sides: a ramp for the emperor's carriage, one for the subscribers.
        x, z = 4.5, s * 42.0
        for i in range(9):
            a = s * math.pi * (i + 0.5) / 9
            F = around(a, 8.4, 0, x, z)
            w = math.tan(math.pi / 18) * 8.4
            k.arch(stone, F, -w, w, 0, 8.2, 0, w * 0.62, 5.8, 0.6, 0.7, 6, (0.25, 0.2), dark)
            k.arch(stone, F, -w, w, 8.2, 21, 0, w * 0.55, 17.0, 9.4, 0.6, 6, (0.25, 0.2), dark)
            k.column(trim, around(s * math.pi * i / 9, 8.9, 0, x, z), 0, 0, 8.6, 19.6, 0.42, 8)
        k.turned(trim, [(8.5, 7.8), (9.4, 8.1), (9.4, 8.7), (8.5, 8.8)], 36, (x, 0, z))
        k.turned(trim, [(8.6, 19.4), (9.6, 20.2), (9.6, 21.2), (8.2, 21.3), (8.2, 24.6), (8.7, 24.9), (8.7, 25.5), (8.0, 25.6)], 36, (x, 0, z))
        k.turned(green, [(8.0, 25.5), (7.8, 27.6), (6.9, 30.2), (5.0, 32.6), (2.4, 34.0), (1.0, 34.3)], 32, (x, 0, z))
        for i in range(12):
            a = TAU * i / 12
            k.pipe(green, [(x + math.cos(a) * r, y, z + math.sin(a) * r) for r, y in ((8.1, 25.6), (7.9, 27.7), (7.0, 30.3), (5.1, 32.7), (2.4, 34.1))], 0.2, 4)
        k.turned(green, [(1.3, 34.2), (1.3, 35.2), (0.9, 35.5), (0.5, 36.4), (0.1, 38.0)], 12, (x, 0, z))
        for a, b in ((-4.4, 33), (13.4, 33)):
            k.poly(stone, (a, 0, s * b), (a, 0, s * 42), (a, 21, s * 42), (a, 21, s * b))
    front(facing(-65, 0, -1, 0), 29.5, 9)
    for s in (-1, 1):
        k.poly(stone, (-37, 0, s * 29.4), (-37, 0, s * 33), (-37, 21, s * 33), (-37, 21, s * 29.4))
        k.poly(stone, (63, 0, s * 29.6), (63, 0, s * 31.5), (63, 21, s * 31.5), (63, 21, s * 29.6))
    # The front: seven arches between statues, the loggia, the attic with its masks, the two end bays.
    F = facing(71.0, 0, 1, 0)
    w = 22.4
    g = 2 * w / 7
    for i in range(7):
        a = -w + i * g
        k.arch(stone, F, a, a + g, 0, 9.2, a + g / 2, 1.85, 5.4, 0, 3.0, 10, (0.45, 0.3), dark)
        k.poly(dark, F(a, 10.6, -3.2), F(a + g, 10.6, -3.2), F(a + g, 20.0, -3.2), F(a, 20.0, -3.2))
        # Inside the loggia: a window in a gold frame, rose marble over it, a round opening with a bust.
        k.box(gold, (3.4, 0.35, 0.3), (a + g / 2, 16.0, -3.0), F)
        for e in (-1.6, 1.6):
            k.column(rose_, F, a + g / 2 + e, -2.0, 10.6, 16.0, 0.26, 6)
        k.box(rose_, (4.4, 0.9, 1.6), (a + g / 2, 16.4, -2.4), F)
        k.box(stone, (4.8, 2.7, 1.4), (a + g / 2, 17.3, -2.4), F)
        k.grid(gold, [disc(F, r, d, a + g / 2, 18.6, 14) for r, d in ((1.0, -1.7), (1.0, -1.4), (0.78, -1.4), (0.78, -1.65))], True, 25)
        k.poly(dark, *disc(F, 0.8, -1.62, a + g / 2, 18.6, 14))
        rail(k, trim, F, a + 0.9, a + g - 0.9, 10.4, 1.1, -0.4, 0.7)
    for i in range(8):
        s = -w + i * g
        for e in (-0.72, 0.72):
            if abs(s + e) < w + 0.4:
                k.column(trim, F, s + e, -0.2, 10.4, 20.0, 0.5, 10)
        k.box(trim, (2.6, 1.3, 1.6), (s, 9.2, -0.2), F)
        if 0 < i < 7:
            statue(k, trim, F(s, 2.4, 0.6), 3.0)
            k.box(trim, (1.5, 2.4, 1.2), (s, 0, 0.5), F)
    k.box(trim, (2 * w, 1.0, 3.6), (0, 9.4, -1.4), F)
    for e in (-1, 1):
        s = e * (w + 3.6)
        k.arch(stone, F, s - 3.6, s + 3.6, 0, 9.2, s, 1.9, 5.4, 0.6, 1.4, 10, (0.5, 0.4), dark)
        k.arch(stone, F, s - 3.6, s + 3.6, 9.2, 20, s, 1.7, 15.4, 10.6, 0.8, 10, (0.5, 0.4), dark)
        for q in (-3.0, 3.0):
            k.column(trim, F, s + q, 0.55, 10.2, 20.0, 0.5, 10)
        k.box(trim, (7.4, 1.0, 1.4), (s, 9.4, 0.5), F)
        # Its dancers and its poets.
        for q in (-3.1, 0, 3.1):
            statue(k, trim, F(s + q * 0.9, 1.6, 1.2), 3.8, q * 0.2)
        k.box(trim, (7.0, 1.6, 1.8), (s, 0, 1.0), F)
        G = facing(67.0, e * (w + 7.2), 0, e)
        k.arch(stone, G, -4, 4, 0, 9.2, 0, 1.9, 5.4, 0.9, 0.8, 10, (0.5, 0.4), dark)
        k.arch(stone, G, -4, 4, 9.2, 20, 0, 1.7, 15.4, 10.6, 0.8, 10, (0.5, 0.4), dark)
        k.arch(trim, F, s - 3.8, s + 3.8, 26.2, 28.6, s, 3.2, 26.2, 26.2, 0.8, 10, None, trim, rise=0.6)
    W = w + 7.2
    k.cornice(trim, F, -W - 0.5, W + 0.5, [(0, 20.0), (0.5, 20.3), (0.5, 21.4), (1.6, 22.0), (1.6, 22.7), (0.2, 22.9), (0.2, 26.0), (0.9, 26.4), (0.9, 27.1), (-0.8, 27.2)], True)
    for i in range(30):
        s = mix(-W + 1.2, W - 1.2, i / 29)
        k.ball(gold, 0.42, F(s, 26.9, 0.9), (1, 1.2, 1), 6, 5)
        k.box(trim if i % 2 else gold, (1.2, 1.9, 0.25), (s, 23.6, 0.2), F)
    k.poly(lead, F(-W, 27.0, -0.6), F(W, 27.0, -0.6), F(W, 27.0, -12), F(-W, 27.0, -12))
    for e in (-1, 1):
        G = facing(65, e * W, 0, e)
        k.poly(stone, G(-6, 19), G(6, 19), G(6, 27), G(-6, 27))
        # The gilded groups, Harmony and Poetry, a winged figure between two seated ones.
        x, z = 68.6, e * (w + 3.6)
        k.box(stone, (3.4, 1.4, 4.6), (x, 27.0, z))
        statue(k, gold, (x, 28.4, z), 6.4, 0, True)
        for q in (-1.5, 1.5):
            statue(k, gold, (x + 0.3, 28.4, z + q), 3.4)
    k.poly(stone, F(-W, 19, -12), F(W, 19, -12), F(W, 27, -12), F(-W, 27, -12))
    # The house: its round wall, the ribbed green dome and its lantern like a crown.
    c = (9.5, 0, 1.0)
    k.turned(stone, [(18.4, 19), (18.4, 30.5), (19.0, 31.0), (19.0, 32.0), (17.6, 32.2), (17.6, 39.0), (18.4, 39.6), (18.4, 40.8), (17.4, 41.0)], 40, c)
    for i in range(20):
        F = around(TAU * (i + 0.5) / 20, 17.62, 0, c[0], c[2])
        k.grid(trim, [disc(F, r, d, 0, 35.6, 14) for r, d in ((1.35, 0), (1.35, 0.3), (1.05, 0.3), (1.05, 0.04))], True, 25)
        k.poly(dark, *disc(F, 1.06, 0.05, 0, 35.6, 14))
        k.box(trim, (0.8, 6.6, 0.5), (0, 32.2, 0), around(TAU * i / 20, 17.6, 0, c[0], c[2]))
    curve = [(17.4, 40.9), (17.0, 43.0), (15.4, 45.8), (12.4, 48.4), (8.6, 50.2), (4.6, 51.0)]
    k.turned(green, curve, 48, c)
    for i in range(24):
        a = TAU * i / 24
        k.pipe(green, [(c[0] + math.cos(a) * (r + 0.05), y, c[2] + math.sin(a) * (r + 0.05)) for r, y in curve], 0.28, 4)
    k.turned(green, [(4.8, 50.8), (5.2, 51.2), (5.2, 52.0), (3.8, 52.2)], 24, c)
    for i in range(8):
        k.column(green, around(TAU * i / 8, 3.5, 0, c[0], c[2]), 0, 0, 52, 54.6, 0.3, 6)
    k.turned(dark, [(2.8, 52), (2.8, 54.6)], 12, c)
    k.turned(green, [(3.9, 54.5), (4.3, 54.9), (4.0, 55.5), (2.4, 56.8), (0.9, 57.6), (0.5, 58.8), (0.05, 59.6)], 24, c)
    # The stage house: a big plain gable each end, Apollo lifting his lyre over the front one.
    X0, X1, Z = -42.0, -5.0, 27.5
    for s in (-1, 1):
        F = facing((X0 + X1) / 2, s * Z, 0, s)
        h = (X1 - X0) / 2
        k.poly(stone, F(-h, 19), F(h, 19), F(h, 43), F(-h, 43))
        for i in range(7):
            q = mix(-h + 0.6, h - 0.6, i / 6)
            k.box(trim, (1.1, 23, 0.6), (q, 19.6, 0.2), F)
        for i in range(6):
            q = mix(-h + 0.6, h - 0.6, (i + 0.5) / 6)
            k.poly(dark, F(q - 1.0, 36, 0.05), F(q + 1.0, 36, 0.05), F(q + 1.0, 40, 0.05), F(q - 1.0, 40, 0.05))
        k.cornice(trim, F, -h - 0.6, h + 0.6, [(0, 42.4), (0.8, 43.0), (0.8, 44.0), (-0.4, 44.1)], True)
    k.grid(lead, [[(x, 43.6, -Z - 0.4), (x, 56.4, 0), (x, 43.6, Z + 0.4)] for x in (X0, X1)], angle=15)
    for s, x in ((1, X1), (-1, X0)):
        F = facing(x, 0, s, 0)
        k.poly(stone, F(-Z, 19), F(Z, 19), F(Z, 43.6), F(0, 56.4), F(-Z, 43.6))
        for e in (-1, 1):
            k.add(trim, [F(e * (Z + 0.9), 43.0, 0.9), F(e * (Z + 0.9), 44.6, 0.9), F(0, 58.0, 0.9), F(0, 56.4, 0.9), F(e * (Z + 0.9), 44.6, -0.8), F(0, 58.0, -0.8), F(e * (Z + 0.9), 43.0, 0), F(0, 56.4, 0)], [(0, 1, 2, 3), (1, 4, 5, 2), (0, 3, 7, 6)], 20)
            statue(k, bronze, F(e * (Z - 0.5), 45.0, 0.2), 6.0, 0 if s > 0 else math.pi, True)
            k.box(trim, (3, 1.2, 2.4), (e * (Z - 0.5), 44.2, 0), F)
    k.box(trim, (3.0, 2.4, 4.0), (X1, 56.6, 0))
    statue(k, bronze, (X1, 59.0, 0), 7.4)
    for q in (-1.9, 1.9):
        statue(k, bronze, (X1, 58.4, q), 4.2)
    k.pipe(gold, [(X1, 65.4, 0.6), (X1, 68.4, 0.9), (X1, 69.6, 0.4)], 0.12, 5)
    k.pipe(gold, [(X1, 65.4, -0.6), (X1, 68.4, -0.9), (X1, 69.6, -0.4)], 0.12, 5)
    k.pipe(gold, [(X1, 68.2, -0.9), (X1, 68.2, 0.9)], 0.1, 4)
    # Steps along the front.
    for i in range(6):
        k.box(trim, (0.6, 0.26, 2 * W - i * 0.2), (72.0 + i * 0.6, max(0, 1.1 - i * 0.22), 0))
    return k.node("opera-garnier", 7.0, 0.45, 14)


# ------------------------------------------------------------------ the Louvre's pyramid

def louvre_pyramid():
    # Glass lozenges on a fine steel net, 35 m square and 21.6 m high, three small ones round it, and the
    # still black pools between.
    k = Kit()
    pane = mat("lp_glass", 0x8FA6AE, 0.08, 0.25)
    steel = mat("lp_steel", 0xC6CBCD, 0.35, 0.7)
    pool = mat("lp_water", 0x20282C, 0.05, 0.3)
    kerb = mat("granite", 0x6D6A66, 0.6)

    def pyramid(x, z, half, tall, n, r):
        for ax, az in SIDES:
            F = Frame((x, 0, z), (-az, ax), (ax, az))
            P = lambda s, t: F(s * half * (1 - t), 0.25 + tall * t, half * (1 - t))  # noqa: E731
            k.poly(pane, P(-1, 0), P(1, 0), P(0, 1))
            # The net: lines up both diagonals, and level ones.
            for i in range(1, n):
                q = -1 + 2 * i / n
                # (From the foot at q, along the face's own slanted edges.)
                k.pipe(steel, [F(q * half, 0.27, half + 0.02), F((q - 1) / 2 * half, 0.27 + tall * (1 + q) / 2, half * (1 - q) / 2 + 0.02)], r, 3, caps=False)
                k.pipe(steel, [F(q * half, 0.27, half + 0.02), F((q + 1) / 2 * half, 0.27 + tall * (1 - q) / 2, half * (1 + q) / 2 + 0.02)], r, 3, caps=False)
            k.pipe(steel, [P(-1, 0), P(0, 1)], r * 2.2, 4)
            k.pipe(steel, [P(-1, 0), P(1, 0)], r * 2.6, 4)

    pyramid(0, 0, 17.7, 21.4, 18, 0.055)
    for x, z in ((-46, 0), (45, 0), (0, 46)):
        pyramid(x, z, 4.0, 5.0, 6, 0.045)
    # The way in, on the west side.
    k.box(steel, (2.6, 0.3, 4.6), (-17.6, 3.2, 0))
    k.box(pane, (2.2, 3.0, 4.2), (-17.4, 0.2, 0))
    for z in (-2.2, 0, 2.2):
        k.box(steel, (0.12, 3.0, 0.12), (-18.7, 0.2, z))
    # Triangular pools off three corners.
    for tri in (((20.5, 3), (20.5, 33), (38, 18)), ((20.5, -3), (20.5, -33), (38, -18)), ((3, 20.5), (17, 20.5), (17, 34)), ((-3, 20.5), (-17, 20.5), (-17, 34)), ((-20.5, 6), (-20.5, 33), (-38, 18)), ((-20.5, -6), (-20.5, -33), (-38, -18))):
        c = (sum(p[0] for p in tri) / 3, sum(p[1] for p in tri) / 3)
        k.poly(pool, *[(mix(x, c[0], 0.05), 0.34, mix(z, c[1], 0.05)) for x, z in tri])
        out = [(x, z) for x, z in tri]
        k.grid(kerb, [[(x, 0, z) for x, z in out], [(x, 0.42, z) for x, z in out], [(mix(x, c[0], 0.06), 0.42, mix(z, c[1], 0.06)) for x, z in out], [(mix(x, c[0], 0.06), 0.3, mix(z, c[1], 0.06)) for x, z in out]], True, 20)
    return k.node("louvre-pyramid", 4.0, 0.6, 14)


# ------------------------------------------------------------------ columns

def vendome_column():
    # Napoleon's column: bronze from captured cannon wound up it in a ribbon of battles, and him on top.
    k = Kit()
    bronze = mat("vc_bronze", 0x4F6A5C, 0.55, 0.35)
    relief = mat("vc_relief", 0x5B7767, 0.55, 0.35)
    stone = mat("granite", 0x8B8880, 0.8)
    k.box(stone, (9.4, 0.5, 9.4), (0, 0, 0))
    k.box(stone, (8.4, 0.5, 8.4), (0, 0.5, 0))
    k.box(bronze, (6.8, 0.9, 6.8), (0, 1.0, 0))
    k.box(bronze, (5.9, 4.4, 5.9), (0, 1.9, 0))
    for ax, az in SIDES:
        F = facing(ax * 2.95, az * 2.95, ax, az)
        k.relief(relief, F, -2.6, 2.6, 2.1, 6.1, 26, 18, lambda s, y: 0.16 * abs(math.sin(s * 3.1 + math.sin(y * 2.2)) * math.cos(y * 2.7 + s)))
    k.box(bronze, (7.0, 0.8, 7.0), (0, 6.3, 0))
    for x in (-3, 3):
        for z in (-3, 3):
            k.ball(bronze, 0.6, (x, 7.5, z), (1, 1.2, 1), 8, 6)
    k.turned(bronze, [(2.7, 7.0), (2.7, 7.5), (2.3, 7.9), (2.4, 8.3), (1.95, 8.7)], 24)
    n, rows = 40, 132
    y0, y1, turns = 8.7, 37.6, 22
    out = []
    for i in range(rows + 1):
        t = i / rows
        row = []
        for j in range(n):
            a = TAU * j / n
            u = (t * turns - j / n) % 1.0
            edge = 0.07 if u < 0.16 or u > 0.9 else 0.0
            people = 0.05 * abs(math.sin(a * 17 + math.floor(t * turns - j / n) * 2.1)) * math.sin(math.pi * min(1, max(0, (u - 0.16) / 0.74)))
            r = mix(1.9, 1.62, t) + edge + people
            row.append((math.cos(a) * r, mix(y0, y1, t), math.sin(a) * r))
        out.append(row)
    k.grid(relief, out, True, 45)
    k.turned(bronze, [(1.7, 37.5), (2.0, 37.9), (2.3, 38.4)], 24)
    k.box(bronze, (4.6, 0.7, 4.6), (0, 38.4, 0))
    for ax, az in SIDES:
        rail(k, bronze, facing(ax * 2.1, az * 2.1, ax, az), -2.1, 2.1, 39.1, 1.0, 0, 0.6)
    k.turned(bronze, [(1.3, 39.1), (1.3, 40.6), (1.45, 40.8), (0.9, 41.1), (0.6, 41.6)], 16)
    statue(k, bronze, (0, 41.4, 0), 3.6)
    return k.node("vendome-column", 3.0, 0.5, 14)


def luxor_obelisk():
    # Three thousand years old, from the temple at Luxor: rose granite cut with signs, a gold cap, its
    # pedestal showing in gold how it was put up; two fountains either side of it are the square's own.
    k = Kit()
    rosy = mat("granite", 0xC08E74, 0.7)
    sign = mat("lo_signs", 0x8E6450, 0.8)
    base = mat("soapstone", 0xC9BBA8, 0.75)
    gold = mat("lo_gold", 0xE8BD4F, 0.28, 0.75)
    k.box(base, (9.4, 0.4, 9.4), (0, 0, 0))
    k.box(base, (7.4, 0.5, 7.4), (0, 0.4, 0))
    k.box(base, (4.6, 0.9, 4.6), (0, 0.9, 0))
    k.box(base, (3.7, 5.6, 3.7), (0, 1.8, 0), taper=0.96)
    k.box(base, (4.4, 0.8, 4.4), (0, 7.4, 0))
    k.box(base, (3.2, 1.2, 3.2), (0, 8.2, 0))
    y0, y1, a, b = 9.4, 30.6, 1.22, 0.77
    k.box(rosy, (a * 2, y1 - y0, a * 2), (0, y0, 0), taper=b / a)
    k.add(gold, [(-b, y1, -b), (b, y1, -b), (b, y1, b), (-b, y1, b), (0, y1 + 2.8, 0)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], 20)
    import random
    rnd = random.Random(4)
    for ax, az in SIDES:
        F = facing(ax * 1.85, az * 1.85, ax, az)
        for i in range(9):
            s = mix(-1.4, 1.4, i / 8)
            k.pipe(gold, [F(s, 2.6 + rnd.random(), 0.0), F(s * 0.8, 6.2 - rnd.random() * 1.6, 0.0)], 0.035, 3)
        k.box(gold, (3.0, 0.07, 0.06), (0, 2.4, 0.0), F)
        k.box(gold, (2.9, 0.07, 0.06), (0, 6.6, -0.05), F)
        # Three columns of signs down each face.
        for c in (-0.52, 0, 0.52):
            y = y0 + 0.6
            while y < y1 - 0.8:
                t = (y - y0) / (y1 - y0)
                half = mix(a, b, t)
                h = rnd.uniform(0.25, 0.6)
                G = Frame((ax * half, 0, az * half), (-az, ax), (ax, az))
                w = rnd.uniform(0.16, 0.34) * half
                kind = rnd.randrange(3)
                s = c * half * 1.05
                if kind == 0:
                    k.box(sign, (w * 1.6, h * 0.3, 0.05), (s, y, 0.0), G)
                    k.box(sign, (w * 1.6, h * 0.3, 0.05), (s, y + h * 0.55, 0.0), G)
                elif kind == 1:
                    k.poly(sign, *[(p[0] + ax * 0.03, p[1], p[2] + az * 0.03) for p in (G(s - w * 0.8, y), G(s + w * 0.8, y), G(s, y + h))])
                else:
                    k.poly(sign, *[(p[0] + ax * 0.03, p[1], p[2] + az * 0.03) for p in disc(G, h * 0.42, 0, s, y + h / 2, 7)])
                y += h + 0.22
    # The railing round it.
    for ax, az in SIDES:
        F = facing(ax * 6.2, az * 6.2, ax, az)
        k.box(mat("lo_iron", 0x23302B, 0.5, 0.5), (12.4, 0.07, 0.07), (0, 1.0, 0), F)
        k.box(mat("lo_iron", 0x23302B, 0.5, 0.5), (12.4, 0.07, 0.07), (0, 0.2, 0), F)
        for i in range(18):
            k.box(mat("lo_iron", 0x23302B, 0.5, 0.5), (0.07, 1.2, 0.07), (mix(-6.2, 6.2, i / 17), 0, 0), F)
            k.box(gold, (0.1, 0.18, 0.1), (mix(-6.2, 6.2, i / 17), 1.2, 0), F, 0.1)
    return k.node("luxor-obelisk", 3.0, 0.55, 14)


def july_column():
    # In the middle of the Bastille: a green-bronze column banded with the names of the fallen, and the
    # golden Spirit of Freedom on one foot at its top.
    k = Kit()
    bronze = mat("copper", 0x5C8573, 0.6, 0.15)
    gold = mat("jc_gold", 0xE6B94A, 0.28, 0.75)
    stone = mat("marble", 0xDAD5CA, 0.75)
    k.turned(stone, [(9.6, 0), (9.6, 0.5), (8.6, 0.55), (8.6, 2.6), (8.9, 2.8), (8.9, 3.2), (6.6, 3.3)], 40)
    for i in range(32):
        k.box(mat("jc_iron", 0x2A332F, 0.5, 0.5), (0.09, 1.3, 0.09), (0, 3.2, 0), around(TAU * i / 32, 8.5))
    k.turned(mat("jc_iron", 0x2A332F, 0.5, 0.5), [(8.45, 4.4), (8.55, 4.4), (8.55, 4.52), (8.45, 4.52)], 40)
    k.box(stone, (8.0, 2.0, 8.0), (0, 3.2, 0))
    k.box(stone, (6.4, 1.1, 6.4), (0, 5.2, 0))
    k.box(bronze, (5.2, 4.6, 5.2), (0, 6.3, 0))
    k.box(bronze, (6.0, 0.7, 6.0), (0, 10.9, 0))
    F = facing(2.62, 0, 1, 0)
    k.relief(bronze, F, -2.2, 2.2, 6.6, 10.6, 24, 18, lambda s, y: 0.35 * max(0, 1 - abs(s) / 2.1) * abs(math.sin(y * 2.1 + 0.4)) * (0.6 + 0.4 * math.sin(s * 5)))
    k.turned(bronze, [(2.6, 11.6), (2.6, 12.1), (2.2, 12.5), (2.3, 12.9), (1.9, 13.4)], 24)
    n = 24
    for a, b in ((13.4, 20.4), (21.4, 28.0), (29.0, 35.4)):
        ra, rb = (mix(1.9, 1.6, (y - 13.4) / 22) for y in (a, b))
        k.grid(bronze, [[(math.cos(TAU * j / (n * 2)) * r * (1 if j % 2 else 0.94), y, math.sin(TAU * j / (n * 2)) * r * (1 if j % 2 else 0.94)) for j in range(n * 2)] for r, y in ((ra, a), (rb, b))], True, 20)
    for y in (20.4, 28.0):
        r = mix(1.9, 1.6, (y - 13.4) / 22)
        k.turned(gold, [(r, y), (r + 0.16, y + 0.1), (r + 0.16, y + 0.9), (r, y + 1.0)], 32)
    k.turned(bronze, [(1.65, 35.3), (1.75, 35.8), (1.8, 37.0), (2.5, 38.6), (2.6, 39.0)], 24)
    k.box(bronze, (5.2, 0.7, 5.2), (0, 39.0, 0))
    for ax, az in SIDES:
        rail(k, bronze, facing(ax * 2.4, az * 2.4, ax, az), -2.4, 2.4, 39.7, 1.0, 0, 0.6)
    k.turned(bronze, [(1.5, 39.7), (1.5, 41.6), (1.0, 42.2), (1.0, 42.8)], 16)
    k.ball(gold, 0.55, (0, 43.2, 0), segs=10, rings=8)
    # On one foot, wings up, a torch in one hand and a broken chain in the other.
    k.pipe(gold, [(0.0, 43.7, 0), (0.1, 44.9, 0.05), (0.0, 46.0, 0)], [0.13, 0.2, 0.3], 7)
    k.pipe(gold, [(0.0, 46.0, 0), (-0.5, 45.2, -0.1), (-1.3, 44.9, -0.1)], [0.28, 0.19, 0.1], 7)
    k.pipe(gold, [(0, 45.9, 0), (0.1, 46.7, 0), (0.15, 47.4, 0)], [0.32, 0.3, 0.38], 8)
    k.ball(gold, 0.27, (0.25, 47.95, 0), (1, 1.2, 1), 8, 6)
    k.pipe(gold, [(0.15, 47.4, 0.3), (0.5, 47.9, 0.8), (0.8, 48.7, 0.9)], [0.13, 0.11, 0.08], 6)
    k.pipe(gold, [(0.8, 48.6, 0.9), (0.85, 49.2, 0.9)], [0.06, 0.2], 6)
    k.pipe(gold, [(0.15, 47.4, -0.3), (-0.2, 46.9, -0.9), (-0.1, 46.3, -1.3)], [0.13, 0.11, 0.08], 6)
    for e in (-1, 1):
        k.add(gold, [(-0.1, 47.5, e * 0.15), (-0.9, 49.6, e * 0.9), (-1.2, 49.0, e * 1.3), (-1.0, 47.6, e * 1.1), (-0.4, 46.6, e * 0.4)], [(0, 1, 2, 3, 4)], 50)
    return k.node("july-column", 3.0, 0.5, 14)


# ------------------------------------------------------------------ the domes

def pantheon():
    # +x is the front, at the head of Rue Soufflot: a temple front of tall columns under a carved
    # pediment, blank walls with a garland round them, and the dome in its ring of columns.
    k = Kit()
    stone = mat("stone", 0xD6CBB4, 0.88)
    trim = mat("carved", 0xE0D7C3, 0.88)
    dark = glass(0x39424A)
    lead = mat("pa_lead", 0x98A19F, 0.7, 0.15)
    zc = -2.4
    H = 24.0
    # The cross's walls, blind but for their mouldings.
    plan = [(41, 17), (16, 17), (14, 19), (14, 37), (-22, 37), (-22, 19), (-24, 16), (-47, 16), (-47, -18), (-24, -18), (-22, -21), (-22, -42), (14, -42), (14, -21), (16, -20), (41, -20)]
    for i, p in enumerate(plan):
        q = plan[(i + 1) % len(plan)]
        F, h = wall(p, q, (-4, zc))
        # (The corners between the arms look away from the middle too, so each is set by its own side.)
        n = max(1, round(2 * h / 6))
        k.poly(stone, F(-h, 0), F(h, 0), F(h, H), F(-h, H))
        for j in range(n + 1 if h > 3 else 0):
            k.box(trim, (1.1, 17.4, 0.45), (mix(-h, h, j / n), 2.2, 0), F)
        if h > 3:
            for j in range(n):
                s = mix(-h, h, (j + 0.5) / n)
                k.pipe(trim, [F(s + u * h / n * 0.8, 17.6 - 1.1 * (1 - u * u), 0.15) for u in (-1, -0.6, -0.2, 0.2, 0.6, 1)], 0.22, 4)
        k.box(trim, (2 * h + 0.3, 2.2, 0.5), (0, 0, 0.1), F)
    k.band(trim, plan[::-1], [(0, 19.4), (0.5, 19.8), (0.5, 21.2), (1.7, 22.0), (1.7, 22.8), (0.4, 23.0), (0.4, 24.6), (0.6, 24.8), (0.6, 25.2), (-0.4, 25.2)])
    for x0, x1, z0, z1 in ((-47, 41, -19, 16), (-22, 14, -42, 37)):
        long_ = (x1 - x0) > (z1 - z0)
        if long_:
            m = (z0 + z1) / 2
            k.grid(lead, [[(x0, 25.0, z0), (x0 + 6, 31.4, m), (x0, 25.0, z1)], [(x1, 25.0, z0), (x1, 31.4, m), (x1, 25.0, z1)]], angle=15)
            k.poly(lead, (x0, 25.0, z0), (x0 + 6, 31.4, m), (x0, 25.0, z1))
        else:
            m = (x0 + x1) / 2
            k.grid(lead, [[(x0, 25.0, z0), (m, 31.4, z0 + 6), (x1, 25.0, z0)], [(x0, 25.0, z1), (m, 31.4, z1 - 6), (x1, 25.0, z1)]], angle=15)
            for z, e in ((z0, 6), (z1, -6)):
                k.poly(lead, (x0, 25.0, z), (m, 31.4, z + e), (x1, 25.0, z))
    # The porch: six columns across, more behind them, the pediment.
    F = facing(56.0, zc + 0.9, 1, 0)
    w = 17.2
    for i in range(6):
        s = mix(-w + 1.1, w - 1.1, i / 5)
        k.column(trim, F, s, -1.2, 2.4, 21.6, 1.02, 14, taper=0.86)
        k.turned(trim, [(0.95, 19.6), (1.25, 20.2), (1.1, 20.4), (1.5, 21.2), (1.5, 21.6)], 12, F(s, 0, -1.2))
        if i in (0, 1, 4, 5):
            k.column(trim, F, s, -7.6, 2.4, 21.6, 1.02, 12, taper=0.86)
    for e in (-1, 1):
        k.column(trim, F, e * (w + 3.8), -9.5, 2.4, 21.6, 1.02, 12, taper=0.86)
    k.box(stone, (2 * w + 9, 2.4, 13.5), (0, 0, -8.4), F)
    k.box(trim, (2 * w + 1.4, 2.6, 15.5), (0, 21.6, -7.6), F)
    k.box(trim, (2 * w + 3.4, 0.6, 16.6), (0, 24.0, -7.6), F)
    temple_front(k, stone, trim, F, w + 0.6, 24.5, 6.6, 15, 1.5)
    k.grid(lead, [[F(-w - 1.4, 25.2, d), F(0, 32.2, d), F(w + 1.4, 25.2, d)] for d in (0.4, -16)], angle=15)
    D = facing(41.4, zc + 0.9, 1, 0)
    k.poly(mat("pa_door", 0x3C4A42, 0.5, 0.4), D(-2.2, 2.4), D(2.2, 2.4), D(2.2, 11.5), D(-2.2, 11.5))
    k.box(trim, (6.4, 0.8, 0.8), (0, 11.8, 0.2), D)
    for i in range(10):
        k.box(stone, (0.55, 0.26, 2 * w + 2.4), (57.6 + i * 0.5, max(0.0, 2.2 - i * 0.24), zc + 0.9))
    # The dome: a square foot, the ring of columns, the plain upper drum, three shells of stone in lead.
    c = (-3.8, 0, -2.6)
    k.turned(stone, [(20.5, 25), (20.5, 34.4), (21.2, 34.8), (21.2, 35.8), (12.6, 36.0)], 8, c, turn=TAU / 16)
    n = 32
    for i in range(n):
        F = around(TAU * i / n, 12.4, 0, c[0], c[2])
        h = math.tan(math.pi / n) * 12.4
        if i % 2:
            k.arch(stone, F, -h, h, 35.8, 49.4, 0, h * 0.62, 45.8, 38.2, 0.5, 6, (0.2, 0.12), dark)
        else:
            k.poly(stone, F(-h, 35.8), F(h, 35.8), F(h, 49.4), F(-h, 49.4))
        k.column(trim, around(TAU * (i + 0.5) / n, 15.8, 0, c[0], c[2]), 0, 0, 36.6, 48.0, 0.56, 9)
    k.turned(trim, [(16.8, 35.8), (16.8, 36.6), (12.4, 36.7)], 48, c)
    k.turned(trim, [(12.4, 48.0), (16.5, 48.0), (16.5, 49.2), (17.4, 49.8), (17.4, 50.6), (16.3, 50.7), (16.3, 51.8), (15.9, 51.8), (15.9, 50.8), (12.2, 50.9)], 48, c)
    k.turned(stone, [(12.2, 50.8), (12.2, 57.6), (12.9, 58.0), (12.9, 58.8), (12.0, 59.0)], 48, c)
    for i in range(16):
        F = around(TAU * i / 16, 12.42, 0, c[0], c[2])
        k.arch(trim, F, -1.5, 1.5, 51.6, 57.0, 0, 0.95, 54.8, 52.4, 0.12, 6, None, dark)
        k.box(trim, (0.8, 6.6, 0.4), (0, 51, 0), around(TAU * (i + 0.5) / 16, 12.2, 0, c[0], c[2]))
    curve = [(12.0, 58.9), (11.8, 61.4), (11.0, 64.8), (9.4, 68.2), (6.8, 71.2), (4.0, 73.0)]
    k.turned(lead, curve, 48, c)
    for i in range(16):
        a = TAU * (i + 0.5) / 16
        k.pipe(lead, [(c[0] + math.cos(a) * (r + 0.05), y, c[2] + math.sin(a) * (r + 0.05)) for r, y in curve], 0.32, 4)
    k.turned(trim, [(4.0, 72.8), (4.6, 73.2), (4.6, 74.0), (2.4, 74.1)], 24, c)
    for i in range(8):
        F = around(TAU * i / 8, 2.3, 0, c[0], c[2])
        h = math.tan(math.pi / 8) * 2.3
        k.arch(trim, F, -h, h, 74, 79.4, 0, h * 0.6, 77.6, 74.6, 0.3, 6, None, dark)
        k.column(trim, around(TAU * (i + 0.5) / 8, 2.95, 0, c[0], c[2]), 0, 0, 74, 79.0, 0.2, 6)
    k.turned(lead, [(3.3, 79.0), (3.5, 79.4), (3.2, 79.8), (2.2, 81.4), (0.8, 82.4), (0.4, 83.2)], 20, c)
    k.box(trim, (0.24, 3.6, 0.24), (c[0], 83.0, c[2]))
    k.box(trim, (0.24, 0.24, 1.8), (c[0], 85.2, c[2]))
    return k.node("paris-pantheon", 7.0, 0.46, 14)


def invalides_dome():
    # +x is the front, to the south: two storeys of columns stepping forward to the door, and over them
    # the soldiers' gilded dome, Napoleon under it.
    k = Kit()
    stone = mat("stone", 0xD8CCB2, 0.88)
    trim = mat("carved", 0xE2D8C2, 0.88)
    dark = glass(0x39424A)
    lead = mat("id_lead", 0x6E7A80, 0.6, 0.2)
    gold = mat("id_gold", 0xE3B443, 0.3, 0.72)
    zc = 0.5
    H = 27.6
    X0, X1, Z = -24.0, 27.5, 25.5

    def storeys(F, h, n):
        g = 2 * h / n
        for i in range(n):
            a = -h + i * g
            k.arch(stone, F, a, a + g, 0, 13.4, a + g / 2, 1.3, 8.6, 2.6, 0.7, 8, (0.35, 0.25), dark)
            k.arch(stone, F, a, a + g, 13.4, H, a + g / 2, 1.3, 21.4, 15.8, 0.7, 8, (0.35, 0.25), dark)
        for i in range(n + 1):
            for y0, y1 in ((0.8, 12.0), (14.6, 25.0)):
                k.box(trim, (1.15, y1 - y0, 0.55), (-h + i * g, y0, 0.15), F)
        for y in (12.0, 25.0):
            k.cornice(trim, F, -h - 0.5, h + 0.5, [(0, y), (0.4, y + 0.2), (0.4, y + 1.1), (1.2, y + 1.6), (1.2, y + 2.1), (0, y + 2.3)], False)

    for s in (-1, 1):
        storeys(facing((X0 + X1) / 2, zc + s * Z, 0, s), (X1 - X0) / 2, 7)
    storeys(facing(X0, zc, -1, 0), Z, 7)
    storeys(facing(X1, zc, 1, 0), Z, 7)
    k.poly(lead, (X1, H - 0.6, zc + Z), (X0, H - 0.6, zc + Z), (X0, H - 0.6, zc - Z), (X1, H - 0.6, zc - Z))
    for ax, az in SIDES:
        F = facing((X0 + X1) / 2 + ax * (X1 - X0) / 2, zc + az * Z, ax, az)
        rail(k, trim, F, -Z, Z, H - 0.4, 1.3, -0.2, 1.4)
    # The middle of the front, in two steps out, columns on columns, a pediment.
    for reach, w, cols in ((2.6, 11.0, (-10.2, -7.2, 7.2, 10.2)), (4.6, 6.4, (-5.6, -3.2, 3.2, 5.6))):
        F = facing(X1 + reach, zc, 1, 0)
        k.arch(stone, F, -w, w, 0, 13.4, 0, 1.9, 7.6, 0.8, 2.4, 10, (0.45, 0.3), mat("id_door", 0x7A5A34, 0.5, 0.4))
        k.arch(stone, F, -w, w, 13.4, H, 0, 1.8, 21.0, 15.2, 1.2, 10, (0.45, 0.3), dark)
        for e in (-1, 1):
            G = facing(X1 + reach / 2, zc + e * w, 0, e)
            k.poly(stone, G(-reach / 2, 0), G(reach / 2, 0), G(reach / 2, H), G(-reach / 2, H))
        for y in (12.0, 25.0):
            k.cornice(trim, F, -w - 0.4, w + 0.4, [(0, y), (1.2, y + 0.2), (1.2, y + 1.1), (2.0, y + 1.6), (2.0, y + 2.1), (0, y + 2.3)], True)
        for s in cols:
            k.column(trim, F, s, 0.6, 0.8, 12.0, 0.62, 10)
            k.column(trim, F, s, 0.6, 14.4, 25.0, 0.56, 10)
        k.box(trim, (2 * w + 2.4, 0.8, 2.4), (0, 0, 0.6), F)
        k.poly(lead, F(-w, H - 0.4, 0), F(w, H - 0.4, 0), F(w, H - 0.4, -reach), F(-w, H - 0.4, -reach))
    F = facing(X1 + 5.6, zc, 1, 0)
    temple_front(k, stone, trim, F, 7.4, 27.2, 4.4, 5, 0.9, False)
    for s in (-8.4, 8.4):
        statue(k, trim, (X1 + 2.8, H, zc + s), 4.0)
    for i in range(8):
        k.box(trim, (0.6, 0.24, 17 + i * 0.6), (X1 + 7.4 + i * 0.55, max(0, 1.6 - i * 0.22), zc))
    # The drum: paired columns round it, big buttresses at the corners, a smaller drum above.
    c = (1.0, 0, zc)
    k.turned(stone, [(17.6, 27), (17.6, 33.4), (18.2, 33.8), (18.2, 34.6), (13.4, 34.8)], 40, c)
    n = 16
    for i in range(n):
        F = around(TAU * (i + 0.5) / n, 13.2, 0, c[0], c[2])
        h = math.tan(math.pi / n) * 13.2
        k.arch(stone, F, -h, h, 34.6, 46.4, 0, 1.25, 42.4, 36.4, 0.6, 8, (0.3, 0.2), dark)
        for e in (-0.85, 0.85):
            k.column(trim, around(TAU * i / n, 15.0, 0, c[0], c[2]), e, 0, 34.8, 45.2, 0.55, 9)
    for i in range(8):
        k.box(stone, (3.6, 10.6, 2.2), (0, 34.6, 0.9), around(TAU * i / 8, 13.2, 0, c[0], c[2]))
    k.turned(trim, [(13.2, 45.2), (15.9, 45.2), (15.9, 46.2), (16.8, 46.8), (16.8, 47.6), (14.0, 47.8)], 48, c)
    for i in range(n):
        F = around(TAU * (i + 0.5) / n, 12.6, 0, c[0], c[2])
        h = math.tan(math.pi / n) * 12.6
        k.arch(stone, F, -h, h, 47.6, 53.4, 0, 1.0, 51.0, 48.6, 0.5, 8, (0.28, 0.2), dark)
        # A scrolled buttress between each two windows, an urn on it.
        G = around(TAU * i / n, 12.6, 0, c[0], c[2])
        k.box(trim, (1.0, 5.2, 1.9), (0, 47.7, 0.6), G, 0.6)
        k.turned(trim, [(0.3, 0), (0.55, 0.5), (0.45, 1.1), (0.1, 1.7)], 8, G(0, 52.8, 0.8))
    k.turned(trim, [(12.6, 53.2), (13.6, 53.7), (13.6, 54.5), (12.9, 54.7)], 48, c)
    # The dome itself: lead between twelve gilded ribs, a gilded trophy in each bay.
    curve = [(12.9, 54.6), (12.9, 57.0), (12.3, 61.0), (10.9, 65.0), (8.7, 68.6), (5.8, 71.4), (3.6, 72.6)]
    k.turned(lead, curve, 48, c)
    dr = lambda y: next(mix(a[0], b[0], (y - a[1]) / (b[1] - a[1])) for a, b in zip(curve, curve[1:]) if a[1] <= y <= b[1])  # noqa: E731
    for i in range(12):
        a = TAU * i / 12
        for e in (-0.055, 0.055):
            k.pipe(gold, [(c[0] + math.cos(a + e) * (r + 0.08), y, c[2] + math.sin(a + e) * (r + 0.08)) for r, y in curve], 0.3, 4)
        b = a + TAU / 24
        P = lambda u, y: (c[0] + math.cos(b + u) * (dr(y) + 0.12), y, c[2] + math.sin(b + u) * (dr(y) + 0.12))  # noqa: E731
        # Helmet, shields and flags hung down each bay, gilded.
        k.pipe(gold, [P(0, y) for y in (55.8, 60.0, 64.0, 67.0, 69.6)], [0.16, 0.24, 0.2, 0.14, 0.05], 5)
        for y, q, tall in ((57.2, 0.9, 1.5), (60.6, 1.15, 1.9), (64.6, 0.8, 1.4)):
            u = q / dr(y)
            k.grid(gold, [[P(-u * f, y + tall * v), P(0, y + tall * v + 0.02), P(u * f, y + tall * v)] for v, f in ((-0.55, 0.1), (-0.3, 0.72), (0.05, 1.0), (0.32, 0.85), (0.5, 0.3))], angle=60)
        for y, lean in ((59.0, 0.085), (63.0, 0.075)):
            for e in (-1, 1):
                k.pipe(gold, [P(-e * lean * 0.5, y - 1.2), P(e * lean, y + 2.0)], 0.12, 4)
                k.poly(gold, P(e * lean * 0.55, y + 1.0), P(e * lean, y + 2.0), P(e * lean * 1.35, y + 1.3), P(e * lean * 1.1, y + 0.3))
        k.turned(gold, [(0.55, 0), (0.6, 0.4), (0.4, 0.9), (0.05, 1.3)], 8, P(0, 66.4))
    k.turned(gold, [(12.95, 54.6), (13.2, 54.8), (13.2, 55.5), (12.95, 55.6)], 48, c)
    k.turned(gold, [(3.6, 72.4), (4.3, 72.9), (4.3, 73.7), (2.6, 73.8)], 24, c)
    for i in range(4):
        F = around(TAU * (i + 0.5) / 4, 2.0, 0, c[0], c[2])
        k.arch(gold, F, -2.0, 2.0, 73.8, 81.6, 0, 1.0, 79.0, 74.2, 0.4, 8, (0.2, 0.15), dark)
        for e in (-1, 1):
            k.column(gold, F, e * 1.6, 0.7, 73.8, 80.8, 0.28, 8)
    k.turned(gold, [(2.9, 81.4), (3.2, 81.8), (3.0, 82.4), (1.9, 83.4), (1.4, 84.2)], 20, c)
    k.turned(gold, [(1.4, 84.2), (0.95, 90), (0.5, 97), (0.3, 100.6), (0.6, 101.2), (0.1, 101.9)], 8, c)
    k.box(gold, (0.22, 4.0, 0.22), (c[0], 101.6, c[2]))
    k.box(gold, (0.22, 0.22, 1.9), (c[0], 104.0, c[2]))
    return k.node("invalides-dome", 7.0, 0.46, 14)


def madeleine():
    # A Greek temple at the end of Rue Royale: fifty-two Corinthian columns right round it, a flight of
    # steps, the Last Judgement in the pediment.
    k = Kit()
    stone = mat("stone", 0xCFC4AE, 0.88)
    trim = mat("carved", 0xDAD0BB, 0.88)
    dark = mat("ml_shade", 0x8F8676, 0.9)
    lead = mat("ml_roof", 0x8C9492, 0.75, 0.1)
    zc, Z = 4.2, 21.0
    X0, X1 = -46.0, 56.0
    f, y0, y1 = 4.2, 4.4, 24.0
    k.box(stone, (X1 - X0 + 2, f, 2 * Z + 2), ((X0 + X1) / 2, 0, zc))
    k.band(trim, oblong(X0 - 1, X1 + 1, zc - Z - 1, zc + Z + 1)[::-1], [(0, 0), (0.4, 0.05), (0.4, 0.8), (0, 0.9), (0, 3.6), (0.4, 3.8), (0.4, 4.3), (-0.6, 4.4)])
    k.box(stone, (82, 21, 32), (2, f, zc))
    for s in (-1, 1):
        F = facing(2, zc + s * 16, 0, s)
        for i in range(12):
            q = mix(-37, 37, i / 11)
            k.box(dark, (2.3, 6.0, 0.3), (q, 9, 0), F)
            for e in (-1.3, 1.3):
                k.box(trim, (0.35, 6.3, 0.5), (q + e, 9, 0.1), F)
            k.box(trim, (3.2, 0.5, 0.7), (q, 15.2, 0.15), F)
            k.box(trim, (3.2, 0.5, 1.0), (q, 8.6, 0.3), F)
            statue(k, trim, F(q, 9.1, 0.45), 4.8, s * math.pi / 2)

    def pillar(x, z):
        k.turned(trim, [(1.3, y0), (1.3, y0 + 0.35), (1.02, y0 + 0.7), (1.0, y0 + 6), (0.87, y1 - 2.3), (0.98, y1 - 2.1), (1.02, y1 - 1.4), (1.35, y1 - 0.5)], 10, (x, 0, z), angle=40)
        k.box(trim, (2.7, 0.5, 2.7), (x, y1 - 0.5, z))

    for i in range(18):
        x = mix(X0 + 1.4, X1 - 1.4, i / 17)
        for s in (-1, 1):
            pillar(x, zc + s * (Z - 1.4))
    for i in range(1, 7):
        z = zc + mix(-Z + 1.4, Z - 1.4, i / 7)
        for x in (X0 + 1.4, X1 - 1.4, X1 - 7.2):
            pillar(x, z)
    k.band(trim, oblong(X0, X1, zc - Z, zc + Z)[::-1], [(-2.6, y1), (0, y1), (0.15, y1 + 1.0), (0.15, y1 + 2.0), (0.3, y1 + 2.1), (1.6, y1 + 2.7), (1.7, y1 + 3.5), (0, y1 + 3.6)])
    k.poly(stone, *[(x, y1, zc + z) for x, z in ((X0, Z), (X1, Z), (X1, -Z), (X0, -Z))])
    for i in range(60):
        for s in (-1, 1):
            k.box(trim, (0.6, 0.5, 0.6), (mix(X0, X1, (i + 0.5) / 60), y1 + 2.2, zc + s * (Z + 0.6)))
    for x, s in ((X1, 1), (X0, -1)):
        F = facing(x, zc, s, 0)
        temple_front(k, stone, trim, F, Z, y1 + 3.5, 7.6, 4, 1.6)
    k.grid(lead, [[(x, y1 + 3.6, zc - Z - 1.4), (x, y1 + 11.6, zc), (x, y1 + 3.6, zc + Z + 1.4)] for x in (X0, X1)], angle=15)
    F = facing(43.2, zc, 1, 0)
    k.box(mat("ml_door", 0x47584E, 0.5, 0.4), (5.2, 10.6, 0.3), (0, y0, 0), F)
    k.box(trim, (7.4, 1.0, 0.9), (0, y0 + 10.6, 0.2), F)
    # Twenty-eight steps up to it at the front.
    for i in range(14):
        k.box(trim, (0.95, 0.34, 2 * Z - 5), (X1 + 1.6 + i * 0.86, max(0.0, f - 0.34 - i * 0.31), zc))
    for e in (-1, 1):
        k.box(stone, (13, 4.2, 2.4), (X1 + 7.2, 0, zc + e * (Z - 1)))
        statue(k, trim, (X1 + 10.5, 4.2, zc + e * (Z - 1)), 3.4)
    return k.node("madeleine", 6.0, 0.42, 14)


def grand_palais():
    # +x is the front on Avenue Winston-Churchill: a stone colonnade under a barrel of glass and pale green
    # iron, a flat glass dome where it crosses, chariots flying off the corners.
    k = Kit()
    stone = mat("stone", 0xD9CEB6, 0.88)
    trim = mat("carved", 0xE4DAC6, 0.88)
    dark = glass(0x3D474D)
    pane = mat("gp_glass", 0x9DB4B6, 0.14, 0.2)
    iron = mat("gp_iron", 0x7F9C8C, 0.55, 0.3)
    green = mat("copper", 0x5F8F7C, 0.6, 0.15)
    zc = -5.5
    X0, X1, Z, H = -41.0, 51.0, 108.0, 19.0

    def face(F, h, n, cols=False):
        g = 2 * h / n
        for i in range(n):
            a = -h + i * g
            k.arch(stone, F, a, a + g, 0, H, a + g / 2, g * 0.29, 12.4, 2.8, 0.9, 8, (0.35, 0.25), dark)
        for i in range(n + 1):
            if cols:
                k.column(trim, F, -h + i * g, 1.3, 2.6, 16.0, 0.72, 9)
            else:
                k.box(trim, (1.2, 13.4, 0.6), (-h + i * g, 2.6, 0.2), F)
        k.box(stone, (2 * h, 2.6, 2.4 if cols else 0.9), (0, 0, 1.0 if cols else 0.3), F)
        p = 1.9 if cols else 0.5
        k.cornice(trim, F, -h - 0.3, h + 0.3, [(0, 16.0), (p, 16.0), (p, 17.2), (p + 0.9, 17.8), (p + 0.9, 18.6), (0, 18.8)], True)
        rail(k, trim, F, -h, h, 18.8, 1.3, p - 0.2, 1.5)

    for s in (-1, 1):
        face(facing(X1 - 3.0, zc + s * 66, 1, 0), 42, 11, True)
        face(facing((X0 + X1 - 3) / 2, zc + s * Z, 0, s), (X1 - 3 - X0) / 2, 11)
        face(facing(X0, zc + s * 76, -1, 0), 32, 8)
    for (x, z) in ((X1 - 3, X0),):
        k.poly(mat("gp_roof", 0x8C9594, 0.8), (x, 18.8, zc + Z), (z, 18.8, zc + Z), (z, 18.8, zc - Z), (x, 18.8, zc - Z))
    # The wing at the back, where the science museum is.
    W0, Za, Zb = -92.0, -48.0, 49.0
    face(facing(W0, zc + (Za + Zb) / 2, -1, 0), (Zb - Za) / 2, 11)
    for q, s in ((Za, -1), (Zb, 1)):
        face(facing((W0 + X0) / 2, zc + q, 0, s), (X0 - W0) / 2, 6)
    k.poly(mat("gp_roof", 0x8C9594, 0.8), (X0, 18.8, zc + Zb), (W0, 18.8, zc + Zb), (W0, 18.8, zc + Za), (X0, 18.8, zc + Za))
    # The Palais d'Antin behind that, on Avenue Franklin-Roosevelt: a colonnade a little off square to the
    # rest, a porch of paired columns in the middle, and a low dome over its round hall.
    slate = mat("gp_roof", 0x8C9594, 0.8)
    A, B = (-150.0, -67.0), (-138.5, 66.0)
    mx, mz = (A[0] + B[0]) / 2, (A[1] + B[1]) / 2
    long = math.hypot(B[0] - A[0], B[1] - A[1])
    nx, nz = -(B[1] - A[1]) / long, (B[0] - A[0]) / long
    for s in (-1, 1):
        q = s * (long / 4 + 7)
        face(facing(mx + (B[0] - A[0]) / long * q, mz + (B[1] - A[1]) / long * q, nx, nz), long / 4 - 7, 6, True)
    face(facing(-128, -72, 0, -1), 22, 6)
    face(facing(-115, 69, 0, 1), 23.5, 6)
    face(facing(-92, 58, 1, 0), 11, 3)
    face(facing(-106, -60, 1, 0), 12, 3)
    k.poly(slate, (-92, 18.8, 69), (-138.5, 18.8, 69), (-150, 18.8, -72), (-106, 18.8, -72), (-106, 18.8, -48), (-92, 18.8, -48))
    k.turned(stone, [(17, 18), (17, 24), (17.8, 24.4), (17.8, 25.4), (16.6, 25.6)], 32, (-122, 0, mz))
    k.turned(slate, [(16.8, 25.4), (15.8, 30), (12.6, 34.4), (7.4, 37.4), (0.6, 38.6)], 32, (-122, 0, mz))
    k.turned(trim, [(2.2, 38.0), (2.2, 40.6), (2.6, 40.9), (0.2, 42.8)], 12, (-122, 0, mz))
    P = facing(mx + nx * 3, mz + nz * 3, nx, nz)
    for i in (-1, 0, 1):
        k.arch(stone, P, i * 8 - 4, i * 8 + 4, 0, 20, i * 8, 2.5, 10.4, 2.4, 2.2, 10, (0.5, 0.4), dark)
    for i in range(4):
        q = -12 + i * 8
        for e in (-0.9, 0.9):
            k.column(trim, P, q + e, 2.8, 2.4, 16.6, 0.7, 10)
        k.box(trim, (3.8, 2.4, 3.4), (q, 0, 2.6), P)
        statue(k, trim, P(q, 20.4, 2.6), 3.8)
    for e in (-1, 1):
        k.poly(stone, P(e * 12, 0), P(e * 15.5, 0), P(e * 15.5, 20), P(e * 12, 20))
        k.poly(stone, P(e * 15.5, 0, 0), P(e * 15.5, 0, -6), P(e * 15.5, 20, -6), P(e * 15.5, 20, 0))
    k.cornice(trim, P, -15.8, 15.8, [(0, 16.6), (3.8, 16.6), (3.8, 18.0), (4.7, 18.6), (4.7, 19.8), (0, 20.2)], True)
    k.poly(stone, P(-15.5, 20.2, 0), P(15.5, 20.2, 0), P(15.5, 20.2, -8), P(-15.5, 20.2, -8))
    for i in range(12):
        k.box(trim, (27 + i * 0.4, 0.24, 0.6), (0, max(0, 2.2 - i * 0.2), 4.6 + i * 0.55), P)
    # The way in: three great arches between paired columns, stepped forward.
    F = facing(X1 + 4.0, zc, 1, 0)
    w = 24.0
    for i in (-1, 0, 1):
        a = i * 11.4
        k.arch(stone, F, a - 5.7, a + 5.7, 0, 21, a, 3.7, 11.6, 2.4, 3.0, 12, (0.7, 0.5), dark)
    for i in range(4):
        q = -17.1 + i * 11.4
        for e in (-0.95, 0.95):
            k.column(trim, F, q + e, 1.3, 2.4, 17.6, 0.72, 10)
        k.box(trim, (4.0, 2.4, 2.8), (q, 0, 1.0), F)
        statue(k, trim, F(q, 20.8, 1.2), 4.6)
    for e in (-1, 1):
        k.poly(stone, F(e * 17.1, 0), F(e * w, 0), F(e * w, 21), F(e * 17.1, 21))
        G = facing(X1, zc + e * w, 0, e)
        k.poly(stone, G(-4, 0), G(4, 0), G(4, 21), G(-4, 21))
        # The chariots off the corners, four horses each.
        x, z = X1 + 2.5, zc + e * (w - 2.6)
        k.box(stone, (6, 3.4, 5), (x - 1.5, 20.6, z))
        for q in (-1.8, -0.6, 0.6, 1.8):
            k.pipe(green, [(x - 1.6, 25.4, z + q * 0.7), (x + 1.2, 26.4, z + q), (x + 2.6, 28.2, z + q * 1.35), (x + 3.7, 28.0, z + q * 1.5)], [0.7, 0.75, 0.42, 0.22], 7)
            for d in (0.6, 1.3):
                k.pipe(green, [(x + d, 26.0, z + q), (x + d + 1.7, 25.2, z + q * 1.1), (x + d + 2.0, 24.2, z + q * 1.1)], 0.15, 4)
        statue(k, green, (x - 2.0, 25.6, z), 4.4)
        k.box(green, (2.4, 1.6, 2.4), (x - 2.0, 24.0, z))
    k.cornice(trim, F, -w - 0.4, w + 0.4, [(0, 17.6), (2.2, 17.6), (2.2, 18.8), (3.2, 19.4), (3.2, 20.4), (0, 20.8)], True)
    k.poly(stone, F(-w, 20.8, 0), F(w, 20.8, 0), F(w, 20.8, -10), F(-w, 20.8, -10))
    for i in range(12):
        k.box(trim, (0.6, 0.24, 40 + i * 0.4), (X1 + 7 + i * 0.55, max(0, 2.2 - i * 0.2), zc))
    # The glass: a long barrel, one across it, the dome over the crossing.
    def barrel(P, half, reach, base, rise, n, ribs):
        prof = [(math.cos(math.pi * j / n) * half, base + math.sin(math.pi * j / n) ** 0.9 * rise) for j in range(n + 1)]
        k.grid(pane, [[P(u, y, v) for v, y in prof] for u in (-reach, reach)], angle=40)
        m = ribs
        for i in range(m + 1):
            u = mix(-reach, reach, i / m)
            k.pipe(iron, [P(u, y + 0.05, v) for v, y in prof], 0.24, 4, caps=False)
        for j in range(1, n):
            v, y = prof[j]
            k.pipe(iron, [P(-reach, y + 0.05, v), P(reach, y + 0.05, v)], 0.13, 3, caps=False)
        for u in (-reach, reach):
            k.poly(pane, *[P(u, y, v) for v, y in prof])
            k.pipe(iron, [P(u, y, v) for v, y in prof], 0.5, 4)
            for i in range(1, 8):
                v = mix(-half, half, i / 8)
                top = base + math.sin(math.acos(max(-1, min(1, v / half)))) ** 0.9 * rise
                k.pipe(iron, [P(u * 1.001, base, v), P(u * 1.001, top, v)], 0.13, 3)

    k.box(iron, (46, 6.0, 190), (1, 18.6, zc))
    barrel(lambda u, y, v: (1 + v, y, zc + u), 22.0, 95, 24.6, 13.0, 14, 38)
    k.box(iron, (76, 6.0, 43), (-9, 18.6, zc))
    barrel(lambda u, y, v: (-9 + u, y, zc + v), 21.0, 39, 24.6, 13.0, 14, 16)
    c = (-4.0, 0, zc)
    prof = [(23.5, 33.4), (23.0, 35.0), (20.6, 38.4), (16.4, 41.2), (11.0, 43.2), (5.0, 44.4)]
    k.turned(pane, prof, 32, c)
    for i in range(32):
        a = TAU * i / 32
        k.pipe(iron, [(c[0] + math.cos(a) * r, y + 0.05, c[2] + math.sin(a) * r) for r, y in prof], 0.2, 3, caps=False)
    for r, y in prof[:-1]:
        k.turned(iron, [(r + 0.05, y - 0.15), (r + 0.3, y), (r + 0.05, y + 0.15)], 32, c)
    k.turned(iron, [(23.6, 30.0), (24.0, 33.2), (24.0, 33.8), (23.4, 34.0)], 32, c)
    k.turned(pane, [(5.0, 44.4), (5.0, 47.0)], 16, c)
    k.turned(iron, [(5.0, 44.2), (5.5, 44.6), (5.0, 44.9)], 24, c)
    k.turned(iron, [(5.4, 46.8), (5.6, 47.2), (3.6, 48.6), (1.0, 49.4), (0.4, 50.4)], 24, c)
    k.pipe(iron, [(c[0], 50.2, c[2]), (c[0], 58, c[2])], 0.1, 4)
    k.poly(mat("gp_flag", 0x2B4C9B, 0.8), (c[0], 57.8, c[2]), (c[0], 55.8, c[2]), (c[0], 55.8, c[2] + 1.1), (c[0], 57.8, c[2] + 1.1))
    k.poly(mat("gp_flag2", 0xEDEAE2, 0.8), (c[0], 57.8, c[2] + 1.1), (c[0], 55.8, c[2] + 1.1), (c[0], 55.8, c[2] + 2.2), (c[0], 57.8, c[2] + 2.2))
    k.poly(mat("gp_flag3", 0xC43A3A, 0.8), (c[0], 57.8, c[2] + 2.2), (c[0], 55.8, c[2] + 2.2), (c[0], 55.8, c[2] + 3.3), (c[0], 57.8, c[2] + 3.3))
    return k.node("grand-palais", 7.0, 0.5, 12)


BUILD = {f.__name__.replace("_", "-"): f for f in (notre_dame, sacre_coeur, opera_garnier, louvre_pyramid, vendome_column, luxor_obelisk, july_column, invalides_dome, madeleine, grand_palais)}
BUILD["paris-pantheon"] = pantheon

if __name__ == "__main__":
    out, *ids = sys.argv[1:]
    for i in ids or BUILD:
        reset()
        import lib
        lib._mats.clear()
        export(os.path.join(out, i + ".glb"), [BUILD[i]()])
        print("made", i, flush=True)

"""The world's best-known landmarks for City Drive, one file each, in place of the ones
src/drive-app/city/icons.js draws in code (it still draws one whose file won't load).

    ~/bl/bin/python scripts/blender/icons.py OUT_DIR [id ...]
    node scripts/pack-ride-art.mjs --light --to drive/public/cities/kit/icons OUT_DIR/*.glb

Each is as big as the real one, facing +x (its front), +z to its right, standing on y = 0 at its middle.
Its materials' names say what icon-art.js lays over them (courses of stone, say).
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Frame, Kit, around, clamp, ease, figure, hand, head, limb, mix, robe, table  # noqa: E402


def stone():
    return mat("stone", 0xE0D6BE, 0.85)


def arc_de_triomphe():
    """50 m high, 45 wide, 22 deep: the great vault through its front, a small one through each side."""
    k = Kit()
    m = stone()
    carved = mat("carved", 0xDDD2B8, 0.85)
    W, D, half, spring, side, low = 45.0, 22.0, 7.3, 21.7, 4.2, 14.5
    top = 31.0
    fronts = [Frame((D / 2, 0, 0), (0, 1), (1, 0)), Frame((-D / 2, 0, 0), (0, -1), (-1, 0))]
    sides = [Frame((0, 0, W / 2), (-1, 0), (0, 1)), Frame((0, 0, -W / 2), (1, 0), (0, -1))]
    pier = (W / 2 - half) / 2
    rnd = random.Random(4)
    for F in fronts:
        k.arch(m, F, -W / 2, W / 2, 0, top, 0, half, spring, thick=1.6, n=20, hood=(1.3, 0.35))
        # The keystone, and a winged Fame carved either side of the vault's head.
        k.box(m, (1.7, 3.0, 1.1), (0, spring + half - 0.3, 0.3), F, 1.15)
        for s in (-1, 1):
            f = figure(s * 6.6, 25.6, 5.0, rnd, True, True)
            k.relief(carved, F, s * 4.4, s * 9.4, 27.0, 30.9, 20, 16, lambda a, y: f(a, y) * 0.75 + 0.05 if (a * a + (y - spring) ** 2) > 8.7 ** 2 else -0.1)
        for s in (-1, 1):
            mid = s * (half + pier)
            # The great group on each pier, on its own plinth, under a panel of its own.
            k.box(m, (9.4, 3.6, 2.4), (mid, 1.6, 1.1), F)
            k.cornice(m, F, mid - 5.0, mid + 5.0, [(2.3, 4.9), (2.6, 5.2), (2.6, 5.5), (0, 5.6)])
            crowd = [figure(mid + x, 5.5 + y, t, rnd) for x, y, t in ((-2.9, 0, 6.4), (-1.0, 0.3, 7.4), (1.1, 0.2, 6.9), (3.0, 0, 6.0), (0.2, 3.4, 7.0))] + [figure(mid, 9.6, 7.4, rnd, True, True)]
            k.relief(carved, F, mid - 5.0, mid + 5.0, 5.5, 18.4, 60, 76, lambda a, y: 0.05 + max(q(a, y) * (2.3 if i < 4 else 1.7) for i, q in enumerate(crowd)))
            # The panel over it, in its frame.
            frieze = [figure(mid - 4.3 + i * 1.05, 23.6, 3.0, rnd) for i in range(9)]
            k.relief(carved, F, mid - 5.0, mid + 5.0, 23.4, 27.4, 60, 20, lambda a, y: max(q(a, y) for q in frieze) * 1.2 + 0.05)
            for y in (23.0, 27.4):
                k.box(m, (10.8, 0.45, 0.5), (mid, y, 0.2), F)
            for x in (-5.2, 5.2):
                k.box(m, (0.45, 4.0, 0.5), (mid + x, 23.4, 0.2), F)
    for F in sides:
        k.arch(m, F, -D / 2, D / 2, 0, top, 0, side, low, thick=1.6, n=14, hood=(0.9, 0.3))
        k.box(m, (1.1, 2.0, 0.9), (0, low + side - 0.2, 0.2), F, 1.15)
        frieze = [figure(-5.8 + i * 1.05, 23.6, 3.0, rnd) for i in range(12)]
        k.relief(carved, F, -6.4, 6.4, 23.4, 27.4, 70, 20, lambda a, y: max(q(a, y) for q in frieze) * 1.2 + 0.05)
        for y in (23.0, 27.4):
            k.box(m, (13.7, 0.45, 0.5), (0, y, 0.2), F)
        for x in (-6.6, 6.6):
            k.box(m, (0.45, 4.0, 0.5), (x, 23.4, 0.2), F)
    # Inside: the great vault's walls, a side arch through each, and the coffers over it all.
    d = D / 2 - 1.6
    for s in (1, -1):
        F = Frame((0, 0, s * half), (1, 0), (0, -s))
        k.arch(m, F, -d, d, 0, spring, 0, side, low, thick=1.2, n=14, hood=(0.8, 0.25))
        k.cornice(m, F, -D / 2, D / 2, [(0, spring - 1.6), (0.25, spring - 1.4), (0.3, spring - 0.6), (0.75, spring - 0.2), (0.75, spring), (0, spring + 0.05)])
        # Through the pier: plain walls, and a coffered barrel.
        z0, z1 = half + 1.2, W / 2 - 1.6
        for x in (-side, side):
            k.poly(m, (x, 0, s * z0), (x, 0, s * z1), (x, low, s * z1), (x, low, s * z0))
        k.panels(m, lambda u, v, e: (-math.cos(math.pi * v) * (side - e), low + math.sin(math.pi * v) * (side - e), s * mix(z0, z1, u)), 9, 9, 0.17, 0.35)
    k.panels(m, lambda u, v, e: (mix(-d, d, u), spring + math.sin(math.pi * v) * (half - e), -math.cos(math.pi * v) * (half - e)), 11, 13, 0.17, 0.45)
    # Round the outside: the foot, the string under the panels, the great entablature, the attic and its parapet.
    ring = [(D / 2, -W / 2), (D / 2, W / 2), (-D / 2, W / 2), (-D / 2, -W / 2)]
    for F, w, gap in [(f, W, half) for f in fronts] + [(f, D, side) for f in sides]:
        for s in (-1, 1):
            a, b = sorted((s * (gap + 0.05), s * (w / 2 + 0.55)))
            k.cornice(m, F, a, b, [(0.55, 0), (0.55, 1.3), (0.25, 1.6), (0, 1.65)])
        if w == W:
            for s in (-1, 1):
                a, b = sorted((s * (half + 1.3), s * (w / 2 + 0.5)))
                k.cornice(m, F, a, b, [(0, 20.4), (0.2, 20.6), (0.25, 21.2), (0.7, 21.5), (0.7, 21.8), (0, 21.9)])
        else:
            k.cornice(m, F, -w / 2 - 0.5, w / 2 + 0.5, [(0, 20.4), (0.2, 20.6), (0.25, 21.2), (0.7, 21.5), (0.7, 21.8), (0, 21.9)])
    k.band(m, ring, [(0, 31), (0.35, 31), (0.35, 31.6), (0.5, 31.6), (0.5, 32.2), (0.2, 32.3), (0.2, 34.7), (0.6, 34.9), (0.6, 35.5), (1.6, 35.9), (1.7, 36.5), (0.1, 36.8)])
    k.band(m, ring, [(0.1, 36.8), (0.3, 36.8), (0.3, 37.7), (0, 37.9), (0, 39.2), (0, 41.5), (0, 44), (0, 45.4), (0.4, 45.6), (0.4, 46.2), (1.2, 46.6), (1.3, 47.2), (0.4, 47.4), (0.4, 49.2), (0.1, 49.5), (-0.7, 49.5), (-0.7, 47.6)])
    k.poly(m, *[(x, 47.6, z) for x, z in ((D / 2 - 0.7, -W / 2 + 0.7), (D / 2 - 0.7, W / 2 - 0.7), (-D / 2 + 0.7, W / 2 - 0.7), (-D / 2 + 0.7, -W / 2 + 0.7))])
    for F, w in [(f, W) for f in fronts] + [(f, D) for f in sides]:
        # The procession along the frieze, dentils under the cornice, and the attic's shields between its piers.
        n = round(w / 1.15)
        march = [figure(-w / 2 + (i + 0.5) * w / n, 32.4, rnd.uniform(1.8, 2.1), rnd) for i in range(n)]
        k.relief(carved, F, -w / 2, w / 2, 32.35, 34.65, n * 6, 11, lambda a, y: 0.21 + max(march[clamp(int((a + w / 2) / w * n) + e, 0, n - 1)](a, y) for e in (-1, 0, 1)) * 1.1)
        n = round(w / 0.95)
        for i in range(n):
            k.box(m, (0.5, 0.5, 0.55), (-w / 2 + (i + 0.5) * w / n, 35.0, 0.8), F)
        n = 9 if w == W else 5
        for i in range(n + 1):
            k.box(m, (0.9, 7.2, 0.5), (clamp(-w / 2 + i * w / n, -w / 2 + 0.4, w / 2 - 0.4), 37.9, 0.15), F)
        for i in range(n):
            s = -w / 2 + (i + 0.5) * w / n
            for r, e in ((1.65, 0.25), (1.3, 0.42), (0.45, 0.6)):
                pts = [F(s + math.cos(TAU * q / 18) * r, 41.6 + math.sin(TAU * q / 18) * r, e) for q in range(18)]
                foot = [F(s + math.cos(TAU * q / 18) * r * 1.06, 41.6 + math.sin(TAU * q / 18) * r * 1.06, 0) for q in range(18)]
                k.grid(m, [foot, pts], True, 30)
                k.poly(m, *pts)
            for a in (0.8, 0.8 + math.pi / 2):
                c, z = math.cos(a), math.sin(a)
                k.pipe(m, [F(s - c * 2.5, 41.6 - z * 2.5, 0.12), F(s + c * 2.5, 41.6 + z * 2.5, 0.12)], 0.14, 5)
        n = round(w / 2.2)
        for i in range(n + 1):
            k.box(m, (0.7, 1.0, 0.7), (-w / 2 + i * w / n, 49.4, -0.1), F, 0.5)
    return k.node("arc-de-triomphe", 7.0, 0.4)


def colosseum():
    """The amphitheatre, 189 by 156 m: its outer wall four tiers high on the north side, the two tiers
    behind it bare on the south, the broken seating and the walls under the arena's lost floor."""
    k = Kit()
    m = mat("travertine", 0xD6C09A, 0.9)
    brick = mat("oldbrick", 0xC4A88A, 0.95)
    dark = mat("shade", 0x5A4835, 1.0)
    floor = mat("sand", 0xC8B48C, 1.0)
    grass = mat("weeds", 0x8F9468, 1.0)
    A, B, n = 94.5, 78.0, 80
    rnd = random.Random(11)

    def bay(i, inset=0.0):
        t0, t1 = TAU * i / n, TAU * (i + 1) / n
        a, b = A - inset, B - inset
        p, q = (math.cos(t0) * a, math.sin(t0) * b), (math.cos(t1) * a, math.sin(t1) * b)
        w = math.dist(p, q)
        t = ((q[0] - p[0]) / w, (q[1] - p[1]) / w)
        return Frame(((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2), t, (t[1], -t[0])), w, (t0 + t1) / 2

    tiers = [(0.0, 12.4), (12.4, 24.2), (24.2, 35.8)]
    whole = [i for i in range(n) if math.sin(TAU * (i + 0.5) / n) < -0.36]
    for i in whole:
        F, w, _ = bay(i)
        for j, (y0, y1) in enumerate(tiers):
            wide = w * 0.31
            k.arch(m, F, -w / 2, w / 2, y0, y1, 0, wide, y1 - 3.6 - wide, foot=y0 + (0 if not j else 1.2), thick=2.7, n=8, hood=(0.55, 0.18), rear=True)
            k.column(m, F, -w / 2, 0.25, y0 + (0.2 if not j else 1.2), y1 - 2.0, 0.62, 8)
        # The attic: a small window in every other bay, flat pilasters, the brackets that held the awning's masts.
        if i % 2:
            k.arch(m, F, -w / 2, w / 2, 35.8, 48.5, 0, 0.9, 41.4, foot=39.6, thick=2.7, n=2, rise=0.2, rear=True)
        else:
            for d in (0, -2.7):
                k.poly(m, F(-w / 2, 35.8, d), F(w / 2, 35.8, d), F(w / 2, 48.5, d), F(-w / 2, 48.5, d))
        k.poly(m, F(-w / 2, 48.5, 0), F(w / 2, 48.5, 0), F(w / 2, 48.5, -2.7), F(-w / 2, 48.5, -2.7))
        k.box(m, (1.1, 10.6, 0.5), (-w / 2, 36.4, 0.15), F)
        for s in (-0.25, 0, 0.25):
            k.box(m, (0.6, 0.8, 0.9), (s * w, 44.2, 0.4), F)
        for y, p in ((12.4, 0.9), (24.2, 0.9), (35.8, 0.9), (48.5, 1.2)):
            k.cornice(m, F, -w / 2 - 0.12, w / 2 + 0.12, [(0, y - 2.1), (0.3, y - 2.0), (0.3, y - 1.2), (0.45, y - 1.1), (0.45, y - 0.7), (p, y - 0.4), (p, y), (0, y + 0.25)], False)
        # The passage's floors behind each tier.
        for y in (12.4, 24.2):
            G = bay(i, 8.5)[0]
            g0, g1 = bay(i, 8.5)[1] / 2, w / 2
            k.poly(m, F(-g1, y, -2.7), F(g1, y, -2.7), G(g0, y, 0), G(-g0, y, 0))
    # Its two broken ends, shored up in brick: one a sloping wedge, one stepped arches.
    for i, s in ((whole[0], -1), (whole[-1], 1)):
        F, w, _ = bay(i)
        e = s * w / 2
        run = 13.0
        steps = [(0, 48.5), (0.18, 40), (0.36, 31), (0.6, 20), (0.82, 9), (1, 0)]
        for d in (0.1, -2.8):
            k.poly(brick, *[F(e + s * run * t, y, d) for t, y in steps], F(e, 0, d))
        k.grid(brick, [[F(e + s * run * t, y, d) for t, y in steps] for d in (0.1, -2.8)], angle=10)
    # The ring behind, two tiers of plain arches all round, and what's left of a third.
    for i in range(n):
        F, w, mid = bay(i, 8.5)
        for j, (y0, y1) in enumerate(((0.0, 12.0), (12.0, 23.6))):
            wide = w * 0.29
            k.arch(m if j or i % 7 else brick, F, -w / 2, w / 2, y0, y1, 0, wide, y1 - 3.4 - wide, foot=y0 + (0 if not j else 1.0), thick=3.4, n=6, back=dark, hood=(0.4, 0.14))
            k.box(m, (1.0, y1 - y0 - 1.4, 0.5), (-w / 2, y0, 0.2), F)
            k.cornice(m, F, -w / 2 - 0.1, w / 2 + 0.1, [(0, y1 - 1.4), (0.3, y1 - 1.3), (0.3, y1 - 0.6), (0.7, y1 - 0.3), (0.7, y1), (0, y1 + 0.2)], False)
        behind = i in whole
        h = 36.0 if behind else 23.6 + max(0, 4.5 * math.sin(mid * 3.1) + 3.0 * math.sin(mid * 11 + 1) + rnd.uniform(0, 2.4))
        k.box(brick, (w + 0.15, h - 23.6 + 0.1, 3.4), (0, 23.6, -1.7), F)
        if behind and i % 2:
            k.box(dark, (w * 0.4, 5.5, 0.1), (0, 26.5, -3.45), F)
    # The seating: worn steps down to the arena, cut by the stairs, eaten into here and there.
    steps = 15
    seg = 160
    worn = [[rnd.uniform(-0.55, 0.45) for _ in range(seg)] for _ in range(steps + 1)]
    rows = []
    for j in range(steps + 1):
        t = j / steps
        a, b = mix(A - 11.8, 45.5, t), mix(B - 11.8, 29.5, t)
        high = mix(23.5, 3.8, t ** 0.85) - (1.6 if 5 <= j <= 6 else 0)
        for lift in (0, 1):
            y = high if not lift else mix(23.5, 3.8, (min(j + 1, steps) / steps) ** 0.85)
            row = []
            for q in range(seg):
                an = TAU * q / seg
                cut = -1.9 if q % 10 == 0 and 1 < j < 14 else 0
                bite = -3.2 * max(0, math.sin(an * 5 + j * 0.3) * math.sin(an * 13 + 2) - 0.45)
                row.append((math.cos(an) * a, max(2.0, y + worn[j][q] + cut + bite), math.sin(an) * b))
            rows.append(row)
    k.grid(brick, rows, True, 25)
    # The passages' mouths in it.
    for i in range(0, n, 4):
        an = TAU * (i + 0.5) / n
        for t in (0.42, 0.72):
            a, b = mix(A - 11.8, 45.5, t), mix(B - 11.8, 29.5, t)
            c, s = math.cos(an), math.sin(an)
            nx, nz = c / a, s / b
            l = math.hypot(nx, nz)
            F = Frame((c * a, 0, s * b), (nz / l, -nx / l), (-nx / l, -nz / l))
            y = mix(23.5, 3.8, t ** 0.85) - 1.6
            k.arch(brick, F, -1.9, 1.9, y - 1, y + 4.2, 0, 1.15, y + 2.2, foot=y, thick=1.6, n=6, back=dark, rear=True)
            k.box(brick, (3.8, 0.4, 3.2), (0, y + 4.2, -1.6), F)
    # The arena's wall, its sand, and the walls under the half of its floor that's gone.
    k.turned(m, [(1, -0.5), (1, 3.8), (1.03, 4.0), (1.03, 3.6)], 96, scale=(45.5, 29.5))
    k.turned(floor, [(0.0, 0.62), (1.0, 0.62)], 96, scale=(45.4, 29.4))
    for q in (-20, -15.5, -11, -5, 5, 11, 15.5, 20):
        l = 43.0 * math.sqrt(1 - (q / 29.4) ** 2)
        x0 = -l
        while x0 < 14:
            x1 = min(14, x0 + rnd.uniform(3.5, 7))
            k.box(brick, (x1 - x0 - (0.9 if rnd.random() < 0.6 else 0), rnd.uniform(1.3, 2.4), 0.9), ((x0 + x1) / 2, 0.6, q))
            x0 = x1
    for i in range(26):
        k.box(grass, (rnd.uniform(1, 4), 0.05, rnd.uniform(1, 3)), (rnd.uniform(-34, 12), 0.62, rnd.uniform(-17, 17)))
    k.box(m, (27, 0.5, 40), (28, 2.4, 0), taper=0.86)
    return k.node("colosseum", 8.0, 0.45, 14, broad=True)


def leaning_tower():
    """56 m of white marble: a blind arcade, six open galleries and the bells, leaning 4 degrees to its front."""
    k = Kit()
    m = mat("marble", 0xF0EADC, 0.75)
    grey = mat("greymarble", 0xB9B7B0, 0.75)
    dark = mat("shade", 0x4A443C, 1.0)
    bronze = mat("bronze", 0x6B6A4C, 0.5, 0.4)
    # The foot: 15 blind arches on half columns, striped, a diamond in each head.
    R, low = 7.75, 11.2
    k.turned(m, [(9.4, 0), (9.4, 0.5), (8.7, 0.5), (8.7, 1.0), (8.2, 1.2)], 45)
    n = 15
    for i in range(n):
        F = around(TAU * i / n, R * math.cos(math.pi / n) + 0.35)
        w = 2 * R * math.sin(math.pi / n) + 0.16
        half = w / 2 - 0.36
        k.arch(m, F, -w / 2, w / 2, 1.0, low, 0, half, low - 1.0 - half, thick=0.45, n=10, hood=(0.3, 0.12), back=m)
        k.column(m, F, -w / 2, 0.1, 1.2, low - 1.0 - half, 0.36, 10)
        k.box(grey, (0.75, 0.75, 0.12), (0, 0, 0), lambda s, y, d, F=F: F((s - y) * 0.75, 7.1 + (s + y) * 0.75, d - 0.38))
        for y in (3.0, 4.6, 6.2):
            k.box(grey, (half * 2, 0.22, 0.04), (0, y, -0.43), F)
        if i == 7:
            k.box(dark, (1.5, 3.4, 0.1), (0, 1.2, -0.4), F)
            k.box(m, (2.1, 0.4, 0.4), (0, 4.6, -0.3), F)
    k.turned(m, [(R - 0.2, low), (R + 0.6, low), (R + 0.75, low + 0.25), (R + 1.0, low + 0.35), (R + 1.0, low + 0.6), (6.4, low + 0.62)], 60)
    # The galleries: 30 columns each carrying round arches, a passage behind them, the drum within.
    y, tall = low + 0.6, 5.85
    n = 30
    for t in range(6):
        y1 = y + tall
        k.turned(m, [(6.25, y), (6.25, y1)], 45)
        for q in range(3):
            k.turned(grey, [(6.27, y + 0.9 + q * 1.2), (6.27, y + 1.15 + q * 1.2)], 45)
        for i in range(n):
            a = TAU * i / n
            F = around(a, 7.72 * math.cos(math.pi / n))
            w = 2 * 7.72 * math.sin(math.pi / n)
            half = w / 2 - 0.17
            sp = y1 - 0.75 - half
            k.arch(m, F, -w / 2, w / 2, sp, y1, 0, half, sp, thick=0.42, n=8, hood=(0.13, 0.07), rear=True)
            k.column(m, F, -w / 2, -0.21, y, sp, 0.17, 8)
        k.turned(m, [(7.5, y1 - 0.12), (7.95, y1 - 0.1), (8.05, y1 + 0.05), (8.2, y1 + 0.1), (8.2, y1 + 0.28), (6.2, y1 + 0.3)], 60)
        k.turned(m, [(7.4, y1 - 0.1), (6.2, y1 - 0.1)], 45)
        for i in range(5):
            F = around(TAU * i / 5 + t * 0.7, 6.24)
            k.box(dark, (0.55, 1.5, 0.08), (0, y + 0.3, 0.02), F)
        y = y1 + 0.3
    # The belfry: narrower, big arches with the bells hung in them, and a crown of small ones.
    n = 12
    r, h = 5.7, 5.4
    k.turned(m, [(8.1, y), (8.1, y + 0.9), (7.95, y + 0.9), (7.95, y)], 60)
    for i in range(n):
        F = around(TAU * i / n, r * math.cos(math.pi / n))
        w = 2 * r * math.sin(math.pi / n)
        big = i % 2 == 0
        half = 1.05 if big else 0.6
        sp = y + h - 1.1 - half if big else y + 2.6
        k.arch(m, F, -w / 2, w / 2, y, y + h, 0, half, sp, foot=y + (0.3 if big else 1.0), thick=0.8, n=10, hood=(0.22, 0.1), rear=True)
        k.column(m, F, -w / 2, 0.05, y + 0.1, y + h - 0.6, 0.2, 8)
        if big:
            p = F(0, 0, -0.9)
            k.turned(bronze, [(0.72, 0), (0.6, 0.25), (0.45, 0.9), (0.3, 1.15), (0.05, 1.25)], 14, (p[0], y + 1.5, p[2]))
    k.turned(m, [(r - 0.1, y + h - 0.45), (r + 0.3, y + h - 0.3), (r + 0.45, y + h), (r + 0.45, y + h + 0.2), (r - 0.2, y + h + 0.2), (r - 0.2, y + h + 1.1), (r - 0.6, y + h + 1.1), (r - 0.6, y + h)], 48)
    k.turned(m, [(5.4, y + h), (0, y + h + 0.05)], 36)
    a = math.radians(3.97)
    top = {}
    k.bent(top, lambda x, y, z: (x * math.cos(a) + y * math.sin(a), y * math.cos(a) - x * math.sin(a), z))
    return k.node("leaning-tower", 3.0, 0.4)


def christ_the_redeemer():
    """30 m of statue, his arms out 28 m, on a pedestal with its chapel's door."""
    k = Kit()
    m = mat("soapstone", 0xDEDBD0, 0.85)
    base = mat("granite", 0x8B8983, 0.8)
    dark = mat("shade", 0x3E3A34, 1.0)
    # (The terrace, and its retaining wall down the mountain.)
    k.turned(base, [(12.2, -16), (11.5, -0.4), (11.8, -0.4), (11.8, 0.05), (11.5, 0.05), (11.5, 0.6), (10.8, 0.6), (10.8, 1.0), (0, 1.0)], 40)
    sq = lambda w: [(w, -w), (w, w), (-w, w), (-w, -w)]  # noqa: E731
    k.band(base, sq(4.6), [(0.5, 1.0), (0.5, 1.8), (0.1, 2.0), (0, 2.1), (-0.15, 7.6), (0.1, 7.7), (0.45, 8.1), (0.45, 8.6), (0, 8.7)])
    k.poly(base, *[(x, 8.7, z) for x, z in sq(4.6)])
    F = Frame((-4.5, 0, 0), (0, 1), (-1, 0))
    k.arch(base, F, -1.8, 1.8, 1.0, 6.2, 0, 1.0, 4.0, thick=0.5, n=8, hood=(0.3, 0.2), back=dark)
    k.turned(m, [(4.1, 0), (4.1, 0.7), (3.7, 0.9), (0, 0.9)], 36, (0, 8.7, 0))
    mark = k.mark()

    # His tunic, in long folds, the mantle over it from his left shoulder and round his hips.
    def fold(a, y):
        deep = 0.17 * (1 - 0.72 * ease((y - 9) / 9)) * (1 - 0.8 * ease((y - 19) / 4))
        return deep * ((abs(math.sin(a * 8 + 0.6 * math.sin(y * 0.16))) ** 0.7 - 0.62) + 0.35 * math.sin(a * 5 + y * 0.09))

    def mantle(a, y):
        z = math.sin(a)
        front = max(0.0, math.cos(a))
        line = 14.5 - z * 7.0
        w = ease((line - y) / 0.5) * ease((y - 4.2 - 2.0 * math.sin(a * 1.0 + 0.6)) / 0.5)
        sash = 0.075 * math.sin((y + z * 7.0) * 2.4) * ease((y - line + 5.5) / 1.2) * front
        return w * (0.1 + sash)

    robe(k, m, [(0, 2.35, 3.0, 0, 0), (0.8, 2.3, 2.95, 0, 0), (5, 2.05, 2.75, 0, 0), (10, 1.95, 2.6, 0.05, 0), (14, 1.85, 2.5, 0.1, 0), (18, 1.8, 2.7, 0.1, 0), (21, 1.75, 3.0, 0.1, 0), (23.2, 1.55, 3.0, 0.05, 0), (24.6, 1.2, 2.3, 0, 0), (25.4, 0.85, 1.1, 0.05, 0), (25.9, 0.75, 0.8, 0.1, 0)], fold, 128, 90, mantle)
    # The arms: a wide sleeve hanging from each, open at the wrist.
    for s in (1, -1):
        rows = []
        for i in range(37):
            t = i / 36
            z = mix(1.6, 10.9, t)
            top = 24.75 - 0.35 * t
            drop = mix(4.6, 1.9, ease(t / 0.42)) + 1.35 * ease((t - 0.45) / 0.55)
            thick = mix(1.35, 0.72, ease(t / 0.5))
            row = []
            for q in range(26):
                a = TAU * q / 26
                c, d = math.cos(a), math.sin(a)
                # Round over the arm, thin where the cloth hangs.
                hang = clamp((1 - c) / 2)
                w = thick * mix(1.0, 0.45, hang ** 1.5)
                ripple = 0.16 * math.sin(t * 34 + hang * 3.0) * hang * (0.4 + t)
                row.append((0.05 + d * w + ripple, top - hang * drop, s * (z + 0.25 * hang * ease((t - 0.8) / 0.2))))
            rows.append(row)
        k.grid(m, rows, True, 70)
        end = rows[-1]
        mid = (0.05, 23.2, s * 10.4)
        k.grid(dark, [[tuple(mix(p[e], mid[e], 0.08) for e in range(3)) for p in end], [tuple(mix(p[e], mid[e], 0.75) for e in range(3)) for p in end]], True)
        k.pipe(m, [(0.05, 23.75, s * 9.6), (0.05, 23.7, s * 11.2), (0.08, 23.68, s * 11.9)], [0.5, 0.5, 0.42], 14)
        hand(k, m, (0.1, 23.68, s * 11.9), (0.06, -0.03, s), (0.15, 1, 0), (1, 0, 0), 2.35, 0.4)
    k.pipe(m, [(0.05 + 0.05 * j, 25.2 + 0.4 * j, 0) for j in range(6)], 1.0, 20, 0.85)
    # His hair falls to his shoulders behind.
    robe(k, m, [(24.6, 0.55, 1.15, -0.75, 0), (25.6, 0.75, 1.25, -0.55, 0), (27, 0.95, 1.3, -0.3, 0), (28.4, 0.9, 1.15, -0.15, 0)], lambda a, y: 0.05 * math.sin(a * 13 + y * 1.6), 48, 16)
    head(k, m, (0.42, 28.0, 0), 1.72, 0.2, True, 0.13, long=True)
    k.bent(mark, lambda x, y, z: (x, y + 9.6, z))
    return k.node("christ-the-redeemer", 4.0, 0.42, 24)


def statue_of_liberty():
    """93 m to the torch's flame: the star fort, the granite pedestal and the copper figure."""
    k = Kit()
    granite = mat("granite", 0xB5AE9F, 0.85)
    fort = mat("fortstone", 0xA39C8C, 0.9)
    m = mat("copper", 0x9CC3B0, 0.7, 0.0)
    gold = mat("gold", 0xE8BC52, 0.3, 0.6, 0x6A4A10, 1.0)
    dark = mat("shade", 0x3B4642, 1.0)
    lawn = mat("lawn", 0x7E9A5C, 1.0)
    star = []
    for i in range(22):
        a, r = -TAU * i / 22, 31 if i % 2 else 46
        star.append((math.cos(a) * r, math.sin(a) * r))
    k.band(fort, star, [(0.9, 0), (0.5, 7.2), (0.9, 7.4), (0.9, 8.1), (0.4, 8.2), (0.4, 9.2), (-0.8, 9.2), (-0.8, 8.2)])
    k.turned(lawn, [(0, 8.25), (31.5, 8.25)], 44)
    k.poly(fort, *[(x * 0.985, 8.2, z * 0.985) for x, z in star])
    sq = lambda w: [(w, -w), (w, w), (-w, w), (-w, -w)]  # noqa: E731
    # The terraces, then the pedestal: a rough lower stage with its doors, the loggias, the parapet.
    k.band(granite, sq(19), [(0, 8), (0, 12.6), (0.4, 12.8), (0.4, 13.4), (-0.6, 13.4), (-0.6, 12.8), (-5, 12.8)])
    k.band(granite, sq(13.6), [(0.4, 12.8), (0.4, 14.2), (0, 14.4), (-0.5, 20.6), (0.2, 20.9), (0.5, 21.4), (0.5, 22.0), (-1.4, 22.2)])
    k.band(granite, sq(11.0), [(1.2, 22.1), (0.9, 23.6), (0.2, 24), (0.1, 25)])
    for i in range(4):
        F = around(math.pi / 2 * i, 0)
        # A pillared door in the lower stage, a row of shields over it.
        k.box(granite, (6.4, 0.9, 1.4), (0, 19.0, 13.6), F)
        k.box(dark, (2.4, 4.6, 0.3), (0, 13.6, 13.5), F)
        for s in (-2.4, 2.4):
            k.column(granite, F, s, 13.9, 13.4, 19.0, 0.5, 10)
        for j in range(10):
            s = (j - 4.5) * 2.3
            pts = [F(s + math.cos(TAU * q / 12) * 0.7, 23.0 + math.sin(TAU * q / 12) * 0.7, 12.2) for q in range(12)]
            k.grid(granite, [[F(s + math.cos(TAU * q / 12) * 0.75, 23.0 + math.sin(TAU * q / 12) * 0.75, 11.8) for q in range(12)], pts], True)
            k.poly(granite, *pts)
        # The wall, leaning in, with its loggia: three openings between square piers, dark behind.
        lean = lambda s, y, d, F=F: F(s * mix(1.0, 0.86, (y - 25) / 17), y, mix(11.1, 9.5, (y - 25) / 17) + d)  # noqa: E731
        for a, b in ((-11.1, -5.6), (5.6, 11.1)):
            k.poly(granite, lean(a, 25, 0), lean(b, 25, 0), lean(b, 42, 0), lean(a, 42, 0))
            for j in range(9):
                y = 25.2 + j * 1.85
                k.box(granite, (4.7, 1.5, 0.35), ((a + b) / 2 + (0.35 if a > 0 else -0.35), y, 0.1), lean)
        k.poly(granite, lean(-5.6, 25, 0), lean(5.6, 25, 0), lean(5.6, 28.4, 0), lean(-5.6, 28.4, 0))
        k.poly(granite, lean(-5.6, 38.2, 0), lean(5.6, 38.2, 0), lean(5.6, 42, 0), lean(-5.6, 42, 0))
        k.box(granite, (8.6, 1.6, 0.4), (0, 39.4, 0.1), lean)
        k.poly(dark, lean(-5.6, 28.4, -2.4), lean(5.6, 28.4, -2.4), lean(5.6, 38.2, -2.4), lean(-5.6, 38.2, -2.4))
        for y in (28.4, 38.2):
            k.poly(granite, lean(-5.6, y, 0), lean(5.6, y, 0), lean(5.6, y, -2.4), lean(-5.6, y, -2.4))
        for s in (-5.6, 5.6):
            k.poly(granite, lean(s, 28.4, 0), lean(s, 38.2, 0), lean(s, 38.2, -2.4), lean(s, 28.4, -2.4))
        for s in (-4.9, -1.75, 1.75, 4.9):
            k.column(granite, lean, s, -0.7, 28.4, 38.2, 0.62, 4 if abs(s) > 4 else 10)
        k.box(granite, (11.4, 0.5, 1.0), (0, 28.0, 0.1), lean)
        for j in range(9):
            k.box(granite, (0.6, 0.9, 0.7), ((j - 4) * 2.1, 43.2, 10.0), F)
    k.band(granite, sq(9.5), [(0, 41.8), (0.3, 42.2), (0.3, 43.0), (0.5, 43.2), (0.7, 44.1), (1.4, 44.6), (1.4, 45.2), (1.1, 45.3), (1.1, 46.6), (0.4, 46.6), (0.4, 45.3), (-1.8, 45.3)])
    k.band(granite, sq(7.4), [(0.3, 45.2), (0.3, 47.6), (0.6, 48), (0.6, 48.6), (-7.3, 48.8)])
    mark = k.mark()

    # The stola in long folds; the mantle thrown over her left shoulder, falling across her to the right hip.
    def fold(a, y):
        deep = 0.13 * (1 - 0.55 * ease((y - 10) / 12)) * (1 - 0.8 * ease((y - 23) / 3))
        chest = 0.13 * math.exp(-((y - 22.3) / 1.5) ** 2) * sum(math.exp(-((math.sin(a) - s * 0.42) / 0.27) ** 2) for s in (-1, 1)) * (math.cos(a) > 0)
        return chest + deep * ((abs(math.sin(a * 7.5 + 0.9 * math.sin(y * 0.14 + a))) ** 0.65 - 0.62) + 0.4 * math.sin(a * 4 + y * 0.12))

    def mantle(a, y):
        z = math.sin(a)
        line = 18.0 - z * 6.5
        hem = 7.0 + 3.0 * z + 1.2 * math.sin(a * 6)
        w = ease((line - y) / 0.5) * ease((y - hem) / 0.7)
        cross = 0.055 * math.sin((y + z * 6.0 + math.cos(a) * 1.5) * 1.9)
        return w * (0.1 + cross)

    robe(k, m, [(0, 4.6, 4.9, 0, 0), (1, 4.5, 4.8, 0, 0), (6, 3.9, 4.5, 0, 0), (12, 3.45, 4.2, 0.1, 0), (17, 3.1, 3.75, 0.15, 0), (20, 3.0, 3.6, 0.2, 0), (23, 3.0, 3.9, 0.2, 0), (25.4, 2.5, 4.0, 0.1, 0), (26.8, 1.8, 3.0, 0.05, 0), (27.6, 1.3, 1.5, 0.1, 0), (28.4, 1.15, 1.2, 0.2, 0)], fold, 132, 100, mantle)
    # Her foot steps out from the hem, a broken chain by it.
    k.pipe(m, [(3.2, 0.5, -1.7), (5.2, 0.45, -1.8), (5.9, 0.3, -1.8)], [0.9, 0.75, 0.4], 10, squash=1.1)
    k.pipe(m, [(3.0, 0.6, 1.8), (4.9, 0.5, 1.9), (5.6, 0.3, 1.9)], [0.9, 0.75, 0.4], 10, squash=1.1)
    k.pipe(m, [(0.1 + 0.05 * j, 27.4 + 0.5 * j, 0) for j in range(6)], 1.5, 20, 1.2)
    head(k, m, (0.55, 31.9, 0), 2.35, 0.04, False, 0.1, bun=True)
    # The diadem, its windows and the seven rays.
    cy = 33.35
    ringed = lambda r0, y: [(0.35 + math.cos(-2.0 + 4.0 * j / 30) * r0 * 1.02, cy + y + 0.35 * math.cos(-2.0 + 4.0 * j / 30), math.sin(-2.0 + 4.0 * j / 30) * r0 * 0.94) for j in range(31)]  # noqa: E731
    k.grid(m, [ringed(2.1, -0.75), ringed(2.5, -0.75), ringed(2.75, 0.55), ringed(2.55, 0.95), ringed(2.0, 0.95)], angle=30)
    for j in range(25):
        a = -1.62 + 3.24 * (j + 0.5) / 25
        F = Frame((0.35, 0, 0), (-math.sin(a), math.cos(a)), (math.cos(a) * 1.02, math.sin(a) * 0.94))
        k.poly(dark, *[F(s * 0.095, cy + y + 0.35 * math.cos(a), r) for s, y, r in ((-1, -0.35, 2.6), (1, -0.35, 2.6), (1, 0.3, 2.74), (-1, 0.3, 2.74))])
    for j in range(7):
        a = -1.42 + 2.84 * j / 6
        d = (math.cos(a) * 0.62, math.cos(a) * 0.78 + 0.12, math.sin(a))
        p = (0.35 + d[0] * 2.3, cy + 0.2 + d[1] * 0.9, d[2] * 2.35)
        k.pipe(m, [p, tuple(p[e] + d[e] * 3.1 for e in range(3))], [0.36, 0.05], 4)
    # Her right arm holds the torch up, the sleeve fallen back to the shoulder.
    elbow, wrist = (0.5, 32.0, 5.35), (0.9, 37.4, 5.0)
    limb(k, m, [(0.3, 29.2, 5.0, 1.05), (*elbow, 1.1), (0.75, 34.6, 5.3, 1.02), (*wrist, 0.66), (0.95, 38.3, 4.98, 0.62)])
    limb(k, m, [(0.0, 24.6, 2.5, 1.7), (0.1, 26.6, 3.8, 1.95), (0.25, 28.8, 4.75, 1.85), (0.42, 30.8, 5.25, 1.6), (0.5, 31.7, 5.35, 1.12)], lambda a, t: 0.11 * (abs(math.sin(t * 13 + math.sin(a) * 0.9 + a * 0.5)) ** 0.7 - 0.6) * min(1, 4 * (1 - t)), 32, 44)
    limb(k, m, [(-0.4, 30.0, 5.9, 0.8), (-0.7, 27.6, 5.9, 1.1), (-0.9, 25.0, 5.3, 1.0), (-0.9, 22.0, 4.5, 0.4)], lambda a, t: 0.13 * math.sin(a * 5 + t * 3))
    k.ball(m, 0.85, (0.95, 38.7, 4.98), (1, 1.05, 0.9), 14, 10)
    for j in range(4):
        y = 38.25 + j * 0.34
        k.pipe(m, [(0.3, y, 5.55), (1.35, y + 0.05, 5.75), (1.85, y + 0.05, 5.05), (1.35, y, 4.35)], 0.2, 6)
    torch = (0.95, 0, 4.98)
    k.turned(m, [(0.12, 36.2), (0.35, 36.5), (0.35, 38), (0.42, 39.8), (0.55, 40.2), (1.35, 40.7), (1.5, 41.0), (1.5, 41.15), (0.8, 41.2)], 18, torch)
    k.turned(m, [(1.42, 41.1), (1.42, 41.85), (1.5, 41.85), (1.5, 41.95), (1.36, 41.95), (1.36, 41.1)], 18, torch)
    k.turned(m, [(0.8, 41.1), (0.85, 41.5), (0.7, 41.7)], 14, torch)
    robe(k, gold, [(41.6, 0.72, 0.72, 0, 0), (42.3, 0.98, 0.98, 0, 0), (43.0, 0.85, 0.85, 0.08, 0), (43.8, 0.42, 0.42, 0.18, 0.05), (44.4, 0.05, 0.05, 0.1, 0.1)], lambda a, y: 0.16 * math.sin(a * 5 + y * 3.2), 30, 18, None, torch)
    # Her left holds the tablet against her side.
    limb(k, m, [(0.0, 25.6, -2.6, 1.5), (0.0, 23.2, -4.2, 1.6), (0.1, 19.6, -4.9, 1.35), (1.6, 18.4, -5.1, 1.0), (3.0, 18.2, -4.7, 0.62)], lambda a, t: 0.09 * math.sin(t * 40 + math.sin(a) * 2) * min(1, 3 * (1 - t)), 28, 44)
    limb(k, m, [(-0.3, 24.6, -3.9, 1.2), (-0.3, 20, -5.4, 1.5), (-0.2, 14.5, -5.2, 1.35), (-0.2, 9.5, -4.8, 0.5)], lambda a, t: 0.14 * (abs(math.sin(a * 3 + t * 2)) ** 0.7 - 0.6))
    T = lambda s, y, d: (2.75 + d * 0.86 - s * 0.45 - y * 0.12, 17.2 + y * 0.97, -4.7 + s * 0.88 + d * 0.45 - y * 0.16)  # noqa: E731
    k.box(m, (4.1, 7.2, 0.62), (0, 0, 0), T)
    k.box(m, (3.4, 6.4, 0.12), (0, 0.4, 0.33), T)
    for y in (4.4, 3.4):
        k.box(m, (2.2, 0.4, 0.1), (0, y, 0.42), T)
    for j in range(4):
        k.pipe(m, [T(-0.9 + j * 0.5, -0.2, 0.0), T(-0.9 + j * 0.5, 0.0, 0.55), T(-0.9 + j * 0.5, 1.0, 0.6)], 0.2, 6)
    k.bent(mark, lambda x, y, z: (x, y + 48.7, z))
    return k.node("statue-of-liberty", 5.0, 0.42, 16)


def space_needle():
    """184 m: three pairs of steel legs drawn in at the waist and out again under the top house."""
    k = Kit()
    white = mat("white", 0xEDECE6, 0.6)
    steel = mat("paint", 0xDCDAD2, 0.5, 0.1)
    glass = mat("glass", 0x5F7F90, 0.12, 0.4)
    gold = mat("orange", 0xD98A4A, 0.6)
    dark = mat("shade", 0x4A4C4E, 0.8)
    rows = [(0, 18.5, 3.0), (30, 12.4, 2.2), (60, 8.3, 1.6), (92, 6.6, 1.3), (113, 7.0, 1.3), (135, 9.6, 1.6), (149, 13.5, 2.2)]
    for i in range(3):
        a = TAU * i / 3
        c, s = math.cos(a), math.sin(a)
        for e in (-1, 1):
            loft = []
            for j in range(31):
                y = 149 * j / 30
                r, off = table(rows, y)
                w, d = mix(0.75, 0.55, y / 149), mix(1.7, 1.0, y / 149)
                loft.append([(c * (r + p) - s * (off * e + q), y, s * (r + p) + c * (off * e + q)) for p, q in ((-d, -w), (d, -w), (d, w), (-d, w))])
            k.grid(steel, loft, True, 20)
        for y in (15, 30, 45, 60, 76, 92, 104, 116, 128, 140):
            r, off = table(rows, y)
            F = around(a, r)
            k.box(steel, (off * 2, 0.9, 1.0), (0, y, 0), F)
            k.pipe(steel, [F(0, y + 0.4, 0), (c * 3, y + 0.4, s * 3)], 0.35, 4)
    # The core: six posts, the lifts running up them.
    for i in range(6):
        a = TAU * (i + 0.5) / 6
        k.pipe(steel, [(math.cos(a) * 3.1, 0, math.sin(a) * 3.1), (math.cos(a) * 3.1, 150, math.sin(a) * 3.1)], 0.5, 6)
    k.turned(dark, [(2.6, 0), (2.6, 150)], 12)
    for y in range(8, 148, 7):
        k.turned(steel, [(3.0, y), (3.6, y), (3.6, y + 0.45), (3.0, y + 0.45)], 12)
    for a, y in ((0.52, 40), (2.6, 96), (4.7, 8)):
        c, s = math.cos(a) * 4.7, math.sin(a) * 4.7
        k.turned(gold, [(0.1, 0), (1.2, 0), (1.35, 0.3), (1.35, 1.0)], 10, (c, y, s))
        k.turned(glass, [(1.33, 1.0), (1.33, 2.6)], 10, (c, y, s))
        k.turned(gold, [(1.35, 2.6), (1.35, 3.0), (0.1, 3.4)], 10, (c, y, s))
    # The shop at its foot, the ring at 30 m.
    k.turned(glass, [(15.6, 0), (15.6, 6.4)], 48)
    k.turned(white, [(0, 7.6), (16.5, 7.4), (17, 7.0), (17, 6.4), (15.4, 6.4)], 48)
    for i in range(36):
        F = around(TAU * i / 36, 15.7)
        k.box(white, (0.3, 6.4, 0.4), (0, 0, 0), F)
    k.turned(white, [(4, 31), (15.5, 31), (15.5, 32), (4, 32.2)], 36)
    k.turned(glass, [(14.8, 32), (14.8, 35.2)], 36)
    k.turned(white, [(14, 35.2), (15.8, 35.3), (15.8, 36), (4, 36.4)], 36)
    # The top house: the ribs like a sunburst under it, the restaurant, the deck and its leaning glass, the roof.
    n = 48
    k.turned(white, [(3, 148.6), (11.5, 149.2), (12.4, 150.4)], n)
    for i in range(n):
        F = around(TAU * i / n, 0)
        k.pipe(white, [F(0, 148.2, 8), F(0, 150.6, 14.5), F(0, 153.6, 20.6)], 0.26, 4)
    k.turned(white, [(12.4, 150.4), (20.2, 153.2), (20.8, 153.5), (20.8, 154.3), (18.4, 154.4)], n)
    k.turned(glass, [(18.4, 154.4), (19.0, 157.4)], n)
    k.turned(white, [(19.0, 157.4), (20.9, 157.6), (21.1, 158.0), (20.9, 158.5), (14, 158.6)], n)
    for i in range(24):
        F = around(TAU * i / 24, 0)
        k.pipe(glass, [F(0, 158.5, 20.6), F(0, 160.9, 21.4)], 0.07, 4)
    k.turned(glass, [(20.65, 158.6), (21.35, 160.9)], n)
    k.turned(glass, [(14.0, 158.6), (13.4, 161.6)], n)
    k.turned(gold, [(16.6, 161.4), (16.8, 161.7), (12, 163.4), (7, 165.4), (4.4, 167.4)], n)
    k.turned(white, [(16.6, 161.4), (13, 161.5)], n)
    for i in range(24):
        F = around(TAU * i / 24, 0)
        k.pipe(gold, [F(0, 161.9, 16.6), F(0, 163.6, 12), F(0, 165.6, 7), F(0, 167.5, 4.4)], 0.14, 4)
    k.turned(white, [(4.4, 167.4), (4.4, 169.2), (3.6, 169.6), (2.2, 169.8), (1.6, 173)], 24)
    for i in range(3):
        F = around(TAU * i / 3, 0)
        k.pipe(white, [F(0, 169, 3.8), F(0, 175.5, 0.7), F(0, 178, 0.3)], 0.22, 4)
    k.pipe(white, [(0, 169, 0), (0, 178, 0), (0, 184.4, 0)], [0.7, 0.35, 0.06], 8)
    return k.node("space-needle", 5.0, 0.45, 14)


def cn_tower():
    """553 m: three concrete wings round a six-sided shaft, the main pod at 340 m, the SkyPod at 447 m, the mast."""
    k = Kit()
    concrete = mat("cast", 0xCFCAC0, 0.85)
    dark = mat("podpanel", 0x74797D, 0.6, 0.2)
    glass = mat("glass", 0x4F6B7A, 0.12, 0.4)
    white = mat("white", 0xF1F1EE, 0.5)
    red = mat("red", 0xB9352B, 0.6)
    # The shaft's section: three wings, each a stub that shortens as it climbs, hollows between them.
    wings = [(0, 27.5, 3.6), (20, 23, 3.4), (60, 18.2, 3.2), (120, 14.4, 3.0), (200, 11.6, 2.8), (280, 10.0, 2.6), (336, 9.2, 2.5)]
    loft = []
    for j in range(49):
        y = 336 * (j / 48) ** 1.25
        r, w = table(wings, y)
        core = mix(8.4, 5.6, y / 336)
        row = []
        for i in range(3):
            a = TAU * i / 3 + math.pi / 6
            c, s = math.cos(a), math.sin(a)
            for p, q in ((core, -w * 1.25), (r, -w * 0.82), (r + 0.6, 0), (r, w * 0.82), (core, w * 1.25)):
                row.append((c * p - s * q, y, s * p + c * q))
            b = a + TAU / 6
            row.append((math.cos(b) * core * 0.93, y, math.sin(b) * core * 0.93))
        loft.append(row)
    k.grid(concrete, loft, True, 25)
    for i in range(3):
        # The lifts' glass, in the hollows.
        a = TAU * i / 3 + math.pi / 6 + TAU / 6
        rows = []
        for y in (6, 120, 240, 334):
            q = mix(8.4, 5.6, y / 336) * 0.93 + 0.25
            c, s = math.cos(a), math.sin(a)
            rows.append([(c * q - s * 1.7 * e, y, s * q + c * 1.7 * e) for e in (-1, 1)])
        k.grid(glass, rows)
    k.turned(glass, [(24, 0), (24, 8)], 36)
    k.turned(white, [(23.5, 8), (26, 8), (26, 9), (10, 9.6)], 36)
    # The main pod: the white radome, then its floors of glass and dark panels, stepped in to the roof.
    n = 48
    k.turned(white, [(8, 332.5), (13, 331.6), (17.6, 333), (20, 336), (19.6, 339), (17.5, 340.6)], n, angle=60)
    k.turned(dark, [(17.5, 340.6), (22.6, 341.4), (22.9, 342.2)], n)
    y = 342.2
    for r, h in ((22.9, 3.2), (23.0, 3.2), (22.2, 3.4)):
        k.turned(glass, [(r - 0.4, y), (r - 0.4, y + h - 1.1)], n)
        k.turned(dark, [(r - 0.4, y + h - 1.1), (r + 0.1, y + h - 1.0), (r + 0.1, y + h), (r - 0.6, y + h)], n)
        for i in range(n):
            F = around(TAU * i / n, r - 0.35)
            k.box(dark, (0.22, h - 1.0, 0.3), (0, y, 0), F)
        y += h
    k.turned(dark, [(21.6, y), (21.4, y + 1.3), (21.0, y + 1.3), (20.6, y + 0.2), (17, y + 0.3)], n)
    k.turned(glass, [(17, y), (16.4, y + 3.4)], n)
    k.turned(dark, [(16.4, y + 3.4), (16.8, y + 3.6), (16.8, y + 4.4), (12, y + 5.4), (12, y + 8.4), (7.5, y + 9.2), (6.4, y + 11)], n)
    for i in range(12):
        F = around(TAU * i / 12, 14.4)
        k.box(white, (1.6, 1.4, 1.6), (0, y + 4.6, 0), F)
    # The six-sided shaft on up to the SkyPod.
    k.turned(concrete, [(6.4, 350), (5.2, 400), (4.7, 444)], 6, angle=20)
    k.turned(dark, [(4.7, 441.5), (6.6, 444), (7.5, 445.6)], 24)
    k.turned(glass, [(7.5, 445.6), (7.6, 448.2)], 24)
    k.turned(dark, [(7.6, 448.2), (7.8, 448.4), (7.8, 449.4), (6.8, 451), (4.4, 452), (3.6, 456)], 24)
    # The mast, in steps, its red bands.
    steps = [(456, 2.5), (478, 2.2), (500, 1.7), (520, 1.2), (536, 0.8), (548, 0.45), (553.3, 0.2)]
    for j, ((a, r), (b, q)) in enumerate(zip(steps, steps[1:])):
        k.turned(red if j in (2, 4) else white, [(r, a), (r * 0.95, b), (q, b)], 10)
        k.turned(white, [(r * 1.0, a), (r * 1.3, a), (r * 1.3, a + 0.6), (r, a + 0.7)], 10)
    return k.node("cn-tower", 9.0, 0.45, 14)


BUILD = {f.__name__.replace("_", "-"): f for f in (arc_de_triomphe, christ_the_redeemer, cn_tower, colosseum, leaning_tower, space_needle, statue_of_liberty)}

if __name__ == "__main__":
    out, *ids = sys.argv[1:]
    for i in ids or BUILD:
        reset()
        import lib
        lib._mats.clear()
        export(os.path.join(out, i + ".glb"), [BUILD[i]()])

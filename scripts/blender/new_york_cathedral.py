"""New York's two great pointed churches for City Drive (new-york.py makes them): St Patrick's Cathedral on Fifth Avenue, and Trinity
Church at the head of Wall Street.

On their mapped outlines, their heights and details from photos anyone may look at (metres, y up, +x along the heading each is given in
src/drive-app/city/icon-places.js, uptown for both; +z to the right of that: St Patrick's front looks along -z, Trinity's along +z).
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
from bronzes import GROUND  # noqa: E402
from lib import mat  # noqa: E402
from mason import TAU, Frame, Kit, mix  # noqa: E402
from new_york_round import heads, pierce  # noqa: E402
from new_york_waterside import flown  # noqa: E402
from paris import disc, facing, pinnacle, rose, statue  # noqa: E402

g = GROUND


def y(v):
    return g + v


def flat(k, m, F, s0, s1, v0, v1, d=0.0):
    k.poly(m, F(s0, y(v0), d), F(s1, y(v0), d), F(s1, y(v1), d), F(s0, y(v1), d))


def aside(F, s, d=0.0):
    x, _, z = F(s, 0, d)
    return Frame((x, 0, z), F.t, F.n)


def crocket(k, m, at, r=0.22):
    """A knob of carved leaves, as light as it can be: there are a thousand of them."""
    x, h, z = at
    k.add(m, [(x + r, h - r * 0.4, z), (x - r * 0.5, h - r * 0.4, z + r * 0.87), (x - r * 0.5, h - r * 0.4, z - r * 0.87), (x, h + r * 1.2, z)], [(1, 0, 3), (2, 1, 3), (0, 2, 3)], 179)


def spire(k, m, x, z, r, y0, y1, sides=8, knobs=7, size=0.2):
    """A slim stone spire with leaves up its edges and a carved top."""
    k.turned(m, [(r, y0), (0.08, y1)], sides, (x, 0, z), turn=math.pi / sides, angle=20)
    for j in range(sides):
        a = TAU * (j + 0.5) / sides
        for i in range(1, knobs):
            q = i / knobs
            crocket(k, m, (x + math.cos(a) * (r * (1 - q) + 0.06), y0 + (y1 - y0) * q, z + math.sin(a) * (r * (1 - q) + 0.06)), size * (1 - q * 0.45))
    k.turned(m, [(0.08, y1 - 0.1), (0.3, y1 + 0.25), (0, y1 + 0.8)], 4, (x, 0, z), angle=20)


def gablet(k, m, F, s, half, y0, y1, d=0.0, deep=0.3, knobs=4, size=0.17):
    """A little steep gable standing on a wall, leaves up its edges."""
    front = [F(s - half, y0, d + deep), F(s + half, y0, d + deep), F(s, y1, d + deep)]
    back = [F(s - half, y0, d), F(s + half, y0, d), F(s, y1, d)]
    k.poly(m, *front)
    for i in (1, 2):
        k.poly(m, front[i], front[(i + 1) % 3], back[(i + 1) % 3], back[i])
    for i in range(1, knobs + 1):
        q = i / (knobs + 0.6)
        for e in (-1, 1):
            crocket(k, m, F(s + e * (half * (1 - q) + 0.05), y0 + (y1 - y0) * q, d + deep / 2), size)
    crocket(k, m, F(s, y1 + 0.15, d + deep / 2), size * 1.6)


def pointed(k, stone, trim, deep, glass, door, floor):
    """What a church in the pointed style is made of, in its own stone: walls with windows, buttresses, parapets, gables, doors."""
    tip = lambda half: half * 1.581  # noqa: E731    (How high a pointed head is over its springing.)

    def slab(m, F, s, w, v0, v1, d0, d1, top=False):
        """A block standing against a wall: its front and its two sides ( and its top ), nothing nobody sees."""
        a, b = s - w / 2, s + w / 2
        k.grid(m, [[F(q, y(v), d) for v in (v0, v1)] for q, d in ((b, d0), (b, d1), (a, d1), (a, d0))], False, 10)
        if top:
            k.poly(m, F(a, y(v1), d1), F(b, y(v1), d1), F(b, y(v1), d0), F(a, y(v1), d0))

    def bars(F, mid, half, foot, spring, lights, d):
        """Stone bars down a pointed window, a little arch over each light, rounds of tracery in its head."""
        w = 2 * half / lights
        head = spring - half * 0.12
        for i in range(1, lights):
            slab(trim, F, mid - half + w * i, 0.14, foot, head + 0.2, d - 0.08, d + 0.09)
        for i in range(lights):
            a = mid - half + w * i
            k.grid(trim, [[F(a + w * (0.5 + (q - 0.5) * o), y(head + w * r * o), d + 0.05) for q, r in ((0, 0), (0.2, 0.52), (0.5, 0.82), (0.8, 0.52), (1, 0))] for o in (0.86, 1.1)], False, 10)
        ring = lambda s, v, r: k.grid(trim, [disc(F, r + q, d + 0.1, s, y(v), 10) for q in (0.0, 0.15)], True, 30)  # noqa: E731
        if lights >= 4:
            top = spring + half * 0.72
            ring(mid, top + half * 0.10, half * 0.36)
            for i in range(6):
                t = TAU * i / 6
                k.pipe(trim, [F(mid, y(top + half * 0.10), d), F(mid + math.cos(t) * half * 0.36, y(top + half * 0.10) + math.sin(t) * half * 0.36, d)], 0.05, 3, None, False, 1.0, 179)
            for e in (-1, 1):
                ring(mid + e * half * 0.44, spring + half * 0.36, half * 0.27)
        elif lights >= 2:
            ring(mid, spring + half * 0.72, half * 0.38)

    def window(F, s0, s1, v0, v1, mid, half, foot, spring, lights=2, thick=0.55, m=stone, hood=0.22, n=12, lit=None):
        pierce(k, m, F, s0, s1, y(v0), y(v1), mid, half, y(foot), y(spring), "point", thick, lit or glass, n, (trim, hood, 0.14) if hood else None)
        if lights > 1:
            bars(F, mid, half, foot, spring, lights, -thick + 0.16)

    def buttress(F, s, w, steps, top=None):
        """A buttress stepping in as it climbs: [ ( up to, how proud ) ]; a little gable on it, and a pinnacle over that."""
        low = -1.0
        for i, (high, d) in enumerate(steps):
            slab(stone, F, s, w, low, high, 0, d)
            then = steps[i + 1][1] if i + 1 < len(steps) else 0.0
            a, b = s - w / 2 - 0.06, s + w / 2 + 0.06
            k.poly(trim, F(a, y(high), d + 0.1), F(b, y(high), d + 0.1), F(b, y(high + 1.0), then), F(a, y(high + 1.0), then))
            k.poly(trim, F(b, y(high), d + 0.1), F(b, y(high), then), F(b, y(high + 1.0), then))
            k.poly(trim, F(a, y(high), then), F(a, y(high), d + 0.1), F(a, y(high + 1.0), then))
            low = high
        if top:
            d = steps[-1][1]
            c = F(s, 0, d * 0.45)
            slab(trim, F, s, w * 0.86, low, low + top * 0.4, d * 0.45 - max(0.7, d * 0.8) / 2, d * 0.45 + max(0.7, d * 0.8) / 2, True)
            gablet(k, trim, F, s, w * 0.52, y(low + top * 0.3), y(low + top * 0.52), d * 0.85, 0.08, 0, 0.12)
            spire(k, trim, c[0], c[2], w * 0.4, y(low + top * 0.38), y(low + top * 0.93), 4, 3, 0.2)

    def parapet(F, s0, s1, v, d=0.0, high=1.1, rings=False):
        """A pierced parapet: a rail over a row of rings, or of plain uprights where nobody comes near it."""
        k.box(trim, (s1 - s0, 0.24, 0.36), ((s0 + s1) / 2, y(v), d), F)
        k.box(trim, (s1 - s0, 0.2, 0.36), ((s0 + s1) / 2, y(v + high - 0.2), d), F)
        n = max(1, round((s1 - s0) / (1.15 if rings else 0.8)))
        for i in range(n):
            s = s0 + (s1 - s0) * (i + 0.5) / n
            if rings:
                r = (high - 0.44) / 2
                k.grid(trim, [disc(F, q, d + e, s, y(v + high / 2 + 0.02), 8) for q, e in ((r * 0.55, -0.1), (r * 0.55, 0.1), (r * 1.05, 0.1))], True, 30)
                s = s0 + (s1 - s0) * i / n
            k.grid(trim, [[F(s + q, y(v + h), d + e) for h in (0.22, high - 0.18)] for q, e in ((-0.1, -0.08), (0, 0.13), (0.1, -0.08))], True, 179)

    def crowned(F, s, half, v0, v1, d, arch, deep_=0.4, knobs=6, size=0.24, badge=0.0):
        """A steep gable standing round an arch ( half as wide, its springing ): leaves up its edges, a shield in it, a finial."""
        top = heads("point", s, arch[0] + 0.36, arch[1], 0, 12)
        edge = lambda q: v1 - (v1 - v0) * abs(q - s) / half  # noqa: E731
        low = [(s - half, v0)] + top + [(s + half, v0)]
        high = [(q, max(edge(q), v)) for q, v in low]
        for e, m, o in ((0.0, trim, 1.0), (0.05, stone, 0.80)):      # (The face, and a panel a little proud of it.)
            rows = [[F(q, y(mix(v, w, 0.5 - o / 2)), d + deep_ + e) for (q, v), (_, w) in zip(low, high)], [F(q, y(mix(v, w, 0.5 + o / 2)), d + deep_ + e) for (q, v), (_, w) in zip(low, high)]]
            k.grid(m, rows, False, 20)
        for q in (-1, 1):
            a, b = (s + q * half, v0), (s, v1)
            w = 0.42 if half > 3 else 0.28
            line = [((0.0, 0.0), 0.0), ((0.0, 0.0), deep_ + 0.2), ((w, 0.0), deep_ + 0.2), ((w, 0.0), 0.0)]
            k.grid(trim, [[F(p[0] + q * o[0], y(p[1] + o[0] * 0.3), d + z) for p in (a, b)] for o, z in line][:: 1 if q < 0 else -1], False, 20)
            for i in range(1, knobs + 1):
                t = i / (knobs + 0.6)
                crocket(k, trim, F(s + q * (half * (1 - t) + w * 0.9), y(mix(v0, v1, t) + 0.1), d + deep_ / 2 + 0.1), size)
        if badge:
            c = mix(arch[1] + arch[0] * 1.581, v1, 0.36)
            k.grid(trim, [disc(F, r, d + deep_ + e, s, y(c), 12) for r, e in ((badge, 0), (badge, 0.18), (badge * 0.74, 0.18), (badge * 0.7, 0.04))], True, 30)
            for i in range(4):
                t = TAU * i / 4
                k.poly(deep, *disc(F, badge * 0.3, d + deep_ + 0.09, s + math.cos(t) * badge * 0.36, y(c) + math.sin(t) * badge * 0.36, 8))
        c = F(s, 0, d + deep_ / 2)
        k.box(trim, (0.16, 1.5, 0.16), (s, y(v1), d + deep_ / 2), F)
        for q in range(4):
            t = TAU * q / 4
            crocket(k, trim, (c[0] + math.cos(t) * 0.3, y(v1 + 0.75), c[2] + math.sin(t) * 0.3), 0.24)
        crocket(k, trim, (c[0], y(v1 + 1.6), c[2]), 0.3)

    def portal(F, s0, s1, v1, mid, half, spring, orders, inner):
        """A door in deep carved orders, each on its shafts: tracery in its head, bronze leaves under a pointed arch."""
        pierce(k, stone, F, s0, s1, y(-1), y(v1), mid, half, y(floor), y(spring), "point", 0.4, None, 12, (trim, 0.42, 0.3))
        step = (half - inner) / orders
        for i in range(orders):
            q = half - step * i
            d = -0.4 - 0.42 * i
            pierce(k, trim if i % 2 else stone, F, mid - q - 0.02, mid + q + 0.02, y(floor), y(spring + tip(q) + 0.4), mid, q - step, y(floor), y(spring), "point", 0.42, None, 9, None, d)
            for e in (-1, 1):
                k.pipe(trim, [F(mid + e * (q - step * 0.35), y(floor + 0.7), d + 0.12), F(mid + e * (q - step * 0.35), y(spring - 0.35), d + 0.12)], 0.13, 5, None, False)
                slab(trim, F, mid + e * (q - step * 0.35), 0.34, floor, floor + 0.7, d - 0.05, d + 0.27, True)
                slab(trim, F, mid + e * (q - step * 0.35), 0.42, spring - 0.4, spring, d - 0.05, d + 0.3)
        d = -0.4 - 0.42 * orders
        lintel = spring - 0.5
        k.poly(glass, *[F(s, v, d) for s, v in [(mid + inner, y(lintel)), (mid - inner, y(lintel))][::-1] + heads("point", mid, inner, y(spring), 0, 14)[::-1]])
        rose(k, F, trim, glass, inner * 0.62, y(spring + inner * 0.52), d - 0.02, 8, 18, mid)
        pierce(k, trim, F, mid - inner, mid + inner, y(floor), y(lintel + 0.02), mid, inner * 0.72, y(floor), y(lintel - 0.5 - tip(inner * 0.72)), "point", 0.35, door, 12, (trim, 0.2, 0.1), d + 0.05)
        k.box(trim, (2 * inner, 0.4, 0.3), (mid, y(lintel - 0.2), d + 0.1), F)
        k.box(door, (0.12, lintel - floor - 1.0, 0.1), (mid, y(floor), d - 0.24), F)
        for e in (-1, 1):
            for v in range(4):
                k.box(door, (inner * 0.5, (lintel - floor - 2.4) / 4 - 0.18, 0.08), (mid + e * inner * 0.36, y(floor + 0.25 + (lintel - floor - 2.4) / 4 * v), d - 0.26), F)

    return slab, bars, window, buttress, parapet, crowned, portal


def st_patricks():
    # St Patrick's Cathedral, begun in 1858: white marble in the pointed style. Two towers a hundred metres high, eight-sided over
    # their square lower halves, then spires cut in lozenges with leaves up their edges; between them a deep door under a gable, a
    # great rose window in a pointed arch and a second gable; behind, a nave with aisles, buttresses with pinnacles between tall
    # windows, transepts, and the Lady Chapel's round end.
    k = Kit()
    stone, trim, deep = mat("sp_stone", 0xC9C4B8, 0.9), mat("sp_trim", 0xD9D5CA, 0.87), mat("sp_shade", 0x979185, 0.92)
    glass, slate, door = mat("sp_glass", 0x262D38, 0.22, 0.25), mat("sp_slate", 0x6B7478, 0.8), mat("sp_door", 0x7A6244, 0.5, 0.3)
    iron, pave = mat("sp_iron", 0x3A4446, 0.6, 0.4), mat("sp_pave", 0xB4AFA5, 0.95)
    M, Z, T, H = 0.3, -35.9, 13.5, 4.75          # (The front's middle and line; how far off each tower's middle is, half its width.)
    floor = 0.9
    slab, bars, window, buttress, parapet, crowned, portal = pointed(k, stone, trim, deep, glass, door, floor)

    # ---- The two towers.
    for e in (-1, 1):
        x, z = M + e * T, Z + H
        W, E, N, S_ = facing(x, z - H, 0, -1), facing(x, z + H, 0, 1), facing(x + H, z, 1, 0), facing(x - H, z, -1, 0)
        outer = N if e > 0 else S_
        for F in (W, outer):
            # The door ( or, to the side street, a door as well ), a blind row of arches, a pierced rail.
            portal(F, -H, H, 17.4, 0, 2.75, 6.6, 3, 1.55)
            crowned(F, 0, 3.35, 6.9, 17.8, 0.05, (2.75, 6.6), 0.5, 8, 0.24, 0.62)
            flat(k, stone, F, -H, H, 17.4, 20.2)
            for i in range(9):
                s = -3.6 + 0.9 * i
                k.pipe(trim, [F(s - 0.45, y(17.6), 0.08), F(s - 0.45, y(18.7), 0.08), F(s, y(19.35), 0.08), F(s + 0.45, y(18.7), 0.08), F(s + 0.45, y(17.6), 0.08)], 0.08, 3, None, False, 1.0, 179)
        for F in (W, outer, E, N if e < 0 else S_):
            front = F in (W, outer)
            if not front:
                flat(k, stone, F, -H, H, -1, 20.2)
            parapet(F, -H + 1, H - 1, 20.2, 0.15, 1.2, front)
            window(F, -H, H, 20.2, 35.4, 0, 2.15, 21.8, 27.6, 4, 0.7)
            crowned(F, 0, 2.6, 27.8, 36.6, 0.05, (2.15, 27.6), 0.35, 6, 0.2, 0.42)
            # Two pairs of tall openings, each pair under a gable.
            for s in (-1.25, 1.25):
                for q in (-0.48, 0.48):
                    a, b = sorted((s + q - 0.77 * (1 if q < 0 else -0.0) - (0.0 if q < 0 else 0.48), s + q + (0.48 if q < 0 else 0.77)))
                    pierce(k, stone, F, a, b, y(35.4), y(41.8), s + q, 0.3, y(36.2), y(39.2), "point", 0.7, glass, 8)
                gablet(k, trim, F, s, 1.15, y(39.4), y(42.6), 0.0, 0.25, 4, 0.15)
            for a, b in ((-H, -2.5), (2.5, H)):
                flat(k, stone, F, a, b, 35.4, 41.8)
            k.cornice(trim, F, -H, H, [(0, y(34.9)), (0.22, y(35.0)), (0.22, y(35.25)), (0, y(35.6))])
            k.cornice(trim, F, -H, H, [(0, y(41.3)), (0.3, y(41.5)), (0.3, y(41.9)), (0, y(42.1))])
            for a, b in ((-H, -3.1), (3.1, H)) if front else ((-H, H),):
                k.cornice(trim, F, a, b, [(0, y(1.4)), (0.26, y(1.4)), (0.26, y(1.7)), (0, y(2.0))])
            # A buttress at each corner, stepping in, niches and a pinnacle on it.
            for s in (-H + 0.25, H - 0.25):
                deep_ = [(9.5, 2.1), (19.4, 1.6), (29.0, 1.15), (37.0, 0.75)] if front or (F is E) else [(19.4, 1.0), (29.0, 0.9), (37.0, 0.75)]
                buttress(F, s, 1.7, deep_, 8.4)
                gablet(k, trim, F, s, 0.95, y(18.2), y(21.6), deep_[-3][1] - 0.1, 0.18, 3, 0.15)
                gablet(k, trim, F, s, 0.9, y(27.8), y(31.0), deep_[-2][1] - 0.1, 0.18, 3, 0.15)
        k.poly(deep, *[(x + a * H, y(41.8), z + b * H) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
        # The eight-sided lantern: a tall pair of openings in each face, gables, a pinnacle at each corner; the spire.
        R = 3.75
        face = R * math.tan(math.pi / 8)
        for i in range(8):
            t = TAU * i / 8
            G = Frame((x + math.cos(t) * R, 0, z + math.sin(t) * R), (-math.sin(t), math.cos(t)), (math.cos(t), math.sin(t)))
            for q in (-1, 1):
                a, b = sorted((0, q * face))
                pierce(k, stone, G, a, b, y(41.8), y(57.6), q * face / 2, 0.46, y(44.2), y(52.2), "point", 0.6, glass, 8)
            k.box(trim, (2 * face, 0.3, 0.25), (0, y(48.4), 0.02), G)
            gablet(k, trim, G, 0, face * 0.95, y(53.4), y(60.4), 0.02, 0.28, 5, 0.18)
            parapet(G, -face, face, 43.0, 0.2, 1.0)
            t += math.pi / 8
            far = R / math.cos(math.pi / 8)
            c = (x + math.cos(t) * (far + 0.15), z + math.sin(t) * (far + 0.15))
            k.pipe(trim, [(c[0], y(41.8), c[1]), (c[0], y(57.0), c[1])], 0.3, 6)
            spire(k, trim, c[0], c[1], 0.42, y(57.0), y(62.4), 4, 5, 0.15)
        for a in (-1, 1):
            for b in (-1, 1):
                c = (x + a * (H - 0.7), z + b * (H - 0.7))
                k.box(trim, (1.25, 6.4, 1.25), (c[0], y(41.8), c[1]))
                for i in range(4):
                    ax, az = ((1, 0), (0, 1), (-1, 0), (0, -1))[i]
                    gablet(k, trim, facing(c[0] + ax * 0.62, c[1] + az * 0.62, ax, az), 0, 0.68, y(47.0), y(49.4), 0, 0.1, 2, 0.12)
                spire(k, trim, c[0], c[1], 0.62, y(48.2), y(55.6), 4, 6, 0.18)
        spin = math.pi / 8
        base, top = 3.55, 99.0
        k.turned(stone, [(R + 0.1, y(57.4)), (R + 0.1, y(58.0)), (base, y(58.6)), (0.16, y(top))], 8, (x, 0, z), turn=spin, angle=20)
        at = lambda t, v, out=0.0: (x + math.cos(t) * (base * (top - v) / (top - 58.6) + out), y(v), z + math.sin(t) * (base * (top - v) / (top - 58.6) + out))  # noqa: E731
        for i in range(8):
            t = spin + TAU * i / 8
            k.pipe(trim, [at(t, 58.6, 0.05), at(t, 98.6, 0.05)], [0.2, 0.09], 3, None, False, 1.0, 179)
            for j in range(1, 11):                       # (Leaves up each edge.)
                v = 58.6 + 40.0 * (1 - (1 - j / 11) ** 1.12)
                crocket(k, trim, at(t, v, 0.2), 0.36 * (1 - 0.5 * j / 11))
            for j in range(6):                           # (The lozenges cut in each face.)
                v0, v1 = (58.8 + 39.0 * (1 - (1 - q / 6) ** 1.3) for q in (j, j + 1))
                u = t + TAU / 8
                m0, m1 = (tuple((a + b) / 2 for a, b in zip(at(t, v, 0.02), at(u, v, 0.02))) for v in (v0, v1))
                h0, h1 = at(t, (v0 + v1) / 2, 0.02), at(u, (v0 + v1) / 2, 0.02)
                if j < 5:
                    for p, q in ((m0, h0), (m0, h1), (h0, m1), (h1, m1)):
                        k.pipe(trim, [p, q], 0.085 * (1 - 0.08 * j), 3, None, False, 1.0, 179)
        k.turned(trim, [(0.12, y(98.6)), (0.42, y(98.9)), (0.2, y(99.2)), (0.5, y(99.6)), (0.14, y(100.1)), (0, y(100.3))], 8, (x, 0, z), angle=50)
        k.box(iron, (0.12, 1.9, 0.12), (x, y(100.0), z))
        k.box(iron, (1.0, 0.12, 0.12), (x, y(101.1), z))

    # ---- The front between them: the great door, the rose, the gable.
    w = T - H
    F = facing(M, Z + 0.5, 0, -1)
    portal(F, -w, w, 17.6, 0, 4.25, 8.0, 5, 2.2)
    crowned(F, 0, 5.0, 8.4, 24.4, 0.05, (4.25, 8.0), 0.7, 11, 0.3, 1.0)
    for e in (-1, 1):
        # A niche with a saint each side of the door.
        s = e * 7.1
        flat(k, deep, F, s - 0.7, s + 0.7, 4.6, 9.4, 0.02)
        for q in (-0.75, 0.75):
            k.pipe(trim, [F(s + q, y(1.0), 0.15), F(s + q, y(9.4), 0.15)], 0.13, 6)
        k.box(trim, (1.3, 0.6, 0.8), (s, y(4.0), 0.4), F, 1.1)
        statue(k, trim, F(s, y(4.6), 0.42), 2.9, None, False, "robe" if e < 0 else "bless", 420)
        gablet(k, trim, F, s, 1.0, y(9.0), y(12.6), 0.05, 0.6, 4, 0.16)
    flat(k, stone, F, -w, w, 17.6, 19.4)
    pierce(k, stone, F, -w, w, y(19.4), y(37.2), 0, 5.0, y(21.6), y(27.4), "point", 1.0, glass, 20, (trim, 0.5, 0.35))
    pierce(k, trim, F, -5.02, 5.02, y(21.6), y(36.2), 0, 4.55, y(21.6), y(27.4), "point", 0.3, None, 20, None, -0.45)
    rose(k, F, trim, glass, 4.15, y(28.0), -0.95, 12, 36)
    for i in range(12):
        t = TAU * (i + 0.5) / 12
        k.grid(trim, [disc(F, r, -0.95 + q, math.cos(t) * 3.05, y(28.0) + math.sin(t) * 3.05, 10) for r, q in ((0.5, 0.1), (0.5, 0.42), (0.66, 0.42), (0.66, 0.1))], True, 30)
    k.poly(trim, *[F(s, y(v), -0.85) for s, v in ((-4.5, 21.6), (4.5, 21.6), (4.5, 23.4), (-4.5, 23.4))])
    for i in range(9):
        s = -4.4 + 1.1 * i
        gablet(k, trim, F, s, 0.5, y(21.6), y(24.8 if i in (0, 8) else 24.0), -0.7, 0.15, 2, 0.12)
    parapet(F, -w + 0.5, w - 0.5, 19.6, 0.35, 1.3, True)
    k.poly(stone, F(-w, y(37.2)), F(w, y(37.2)), F(0, y(47.6)))
    # (The gable: its edge in leaves, three rings of tracery, blind arches under them, the cross.)
    for e in (-1, 1):
        a, b = (e * (5.9), 35.0), (0, 48.6)
        k.add(trim, [F(a[0], y(a[1]), 0.6), F(a[0], y(a[1] + 1.0), 0.6), F(b[0], y(b[1] + 1.0), 0.6), F(b[0], y(b[1]), 0.6), F(a[0], y(a[1]), 0), F(a[0], y(a[1] + 1.0), -0.6), F(b[0], y(b[1] + 1.0), -0.6), F(b[0], y(b[1]), 0)], [(0, 1, 2, 3), (1, 5, 6, 2), (0, 3, 7, 4), (0, 1, 5, 4)], 20)
        for i in range(1, 11):
            q = i / 11
            crocket(k, trim, F(mix(a[0], b[0], q), y(mix(a[1], b[1], q) + 1.2), 0.3), 0.36)
    for s, v, r in ((0, 43.8, 1.0), (-1.55, 40.6, 1.05), (1.55, 40.6, 1.05), (-3.1, 37.9, 0.8), (0, 38.2, 0.95), (3.1, 37.9, 0.8)):
        k.poly(glass, *disc(F, r * 0.82, 0.06, s, y(v), 14))
        k.grid(trim, [disc(F, q, d, s, y(v), 14) for q, d in ((r, 0.02), (r, 0.3), (r * 0.8, 0.3), (r * 0.8, 0.04))], True, 30)
        for i in range(3):
            t = TAU * i / 3 + math.pi / 2
            k.pipe(trim, [F(s, y(v), 0.16), F(s + math.cos(t) * r * 0.85, y(v) + math.sin(t) * r * 0.85, 0.16)], 0.08, 4, None, False)
    k.box(trim, (0.5, 1.2, 0.5), (0, y(49.4), 0.0), F)
    k.box(trim, (0.3, 3.0, 0.3), (0, y(50.4), 0.0), F)
    k.box(trim, (1.9, 0.3, 0.3), (0, y(52.0), 0.0), F)
    for q in ((0, 53.5), (-1.0, 52.15), (1.0, 52.15)):
        crocket(k, trim, F(q[0], y(q[1]), 0.0), 0.32)
    for e in (-1, 1):
        buttress(F, e * 5.75, 1.15, [(12.0, 1.7), (22.0, 1.25), (33.0, 0.85)], 7.5)
    # The steps, the whole width of the front, and round by the side doors.
    x0, x1 = M - 20.6, M + 20.6
    for i in range(5):
        a = 6.2 - i * 0.42
        k.box(pave, (x1 - x0 + 2 * (2.0 - i * 0.42), floor / 5, a), ((x0 + x1) / 2, y(floor / 5 * i), Z - a / 2 + 0.6))
    for e in (-1, 1):
        for i in range(5):
            a = 3.6 - i * 0.42
            k.box(pave, (a, floor / 5, 9.5 + 2 * (1.6 - i * 0.4)), (M + e * (T + H + a / 2), y(floor / 5 * i), Z + H))
        p = F(e * 8.8, y(9.0), 2.2)
        k.pipe(iron, [p, F(e * 8.8, y(11.4), 6.0)], 0.06, 5)
        flown(k, (M + e * 8.8, y(6.6), Z - 5.2), 4.6, 2.6, 1.6, "stars" if e < 0 else "gold", (e * 0.25, -0.97), iron, 0.03)

    # ---- The nave: a bay between each buttress, aisles below, the tall wall and its windows over them, the steep roof.
    aisle, upper, eave, ridge = 18.6, 8.4, 31.4, 46.0
    def side(e, z0, z1, n, wall, tall=15.4):
        """A stretch of one side from z0 to z1."""
        L = Frame((M + e * wall, 0, 0), (0, e), (e, 0))
        U = Frame((M + e * upper, 0, 0), (0, e), (e, 0))
        for i in range(n):
            a, b = mix(z0, z1, i / n), mix(z0, z1, (i + 1) / n)
            s0, s1 = sorted((e * a, e * b))
            c = (s0 + s1) / 2
            window(L, s0, s1, -1, tall, c, 1.75, 4.6, 9.6, 3, n=8)
            parapet(L, s0, s1, tall, 0.0, 1.3)
            buttress(L, e * b, 1.25, [(4.0, 2.0), (11.0, 1.4), (17.4, 0.9)], 5.2)
            window(U, s0, s1, tall + 4.0, eave, c, 1.8, tall + 5.6, 25.2, 2, n=6)
            gablet(k, trim, U, c, 2.3, y(26.6), y(34.4), 0.05, 0.3, 3, 0.26)
            parapet(U, s0, s1, eave, 0.1, 1.2)
            buttress(U, e * b, 1.05, [(26.0, 2.4), (32.0, 1.2)], 9.0)
        s0, s1 = sorted((e * z0, e * z1))
        k.cornice(trim, L, s0, s1, [(0, y(3.4)), (0.25, y(3.4)), (0.25, y(3.8)), (0, y(4.2))])
        k.poly(slate, *[(M + e * r, y(v), z) for r, v, z in ((wall - 0.2, tall + 0.2, z0), (wall - 0.2, tall + 0.2, z1), (upper, tall + 4.2, z1), (upper, tall + 4.2, z0))])

    for e in (-1, 1):
        side(e, -26.4, 7.3, 5, aisle)
        side(e, 30.0, 47.0, 3, 18.2, 15.4)
        k.poly(slate, *[(M + e * r, y(v), z) for r, v, z in ((upper + 0.1, eave + 0.3, Z + 1.0), (upper + 0.1, eave + 0.3, 47.0), (0, ridge, 47.0), (0, ridge, Z + 1.0))])
        flat(k, stone, facing(M + e * (aisle + upper) / 2, -26.4, 0, -1), -(aisle - upper) / 2, (aisle - upper) / 2, 0, 15.4)
        # The choir aisles' end, by the Lady Chapel.
        L = Frame((M + e * 18.2, 0, 0), (0, e), (e, 0))
        for a, b in ((47.0, 52.9), (52.9, 58.8)):
            s0, s1 = sorted((e * a, e * b))
            window(L, s0, s1, -1, 15.4, (s0 + s1) / 2, 1.6, 4.6, 9.4, 3, n=8)
            parapet(L, s0, s1, 15.4, 0.0, 1.3)
            buttress(L, e * b, 1.2, [(4.0, 1.8), (11.0, 1.3), (17.0, 0.8)], 4.6)
        Q = facing(M + e * 12.6, 58.8, 0, 1)
        window(Q, -5.6, 5.6, -1, 15.4, 0, 2.2, 4.6, 9.2, 3, n=8)
        parapet(Q, -5.6, 5.6, 15.4, 0.0, 1.3)
        k.poly(slate, (M + e * 18.0, y(15.6), 47), (M + e * 18.0, y(15.6), 58.6), (M + e * 7.0, y(19.4), 57.0), (M + e * 7.0, y(19.4), 47))
    for i in range(40):                                  # (The iron crest along the ridge.)
        z = Z + 2 + 81.0 * i / 39
        k.box(iron, (0.08, 0.95, 0.5), (M, y(ridge - 0.1), z), None, 0.3)
    # The transepts: a door under a gable, a great window over it, a third gable with its cross; a turret at each corner.
    for e in (-1, 1):
        a = 22.7
        F = facing(M + e * a, 18.7, e, 0)
        h, eave_ = 7.6, 31.4
        portal(F, -h, h, 16.4, 0, 2.9, 5.6, 3, 1.6)
        crowned(F, 0, 3.5, 5.9, 16.8, 0.05, (2.9, 5.6), 0.5, 8, 0.22, 0.6)
        parapet(F, -h, h, 16.6, 0.2, 1.2)
        window(F, -h, h, 16.4, eave_ + 1.4, 0, 4.0, 18.4, 25.0, 6, 0.8)
        k.poly(stone, F(-h, y(eave_ + 1.4)), F(h, y(eave_ + 1.4)), F(0, y(ridge + 0.6)))
        for q in (-1, 1):
            A, B = (q * h, eave_ + 0.6), (0, ridge + 1.0)
            k.add(trim, [F(A[0], y(A[1]), 0.4), F(A[0], y(A[1] + 0.9), 0.4), F(B[0], y(B[1] + 0.9), 0.4), F(B[0], y(B[1]), 0.4), F(A[0], y(A[1] + 0.9), -0.5), F(B[0], y(B[1] + 0.9), -0.5)], [(0, 1, 2, 3), (1, 4, 5, 2)], 20)
            for i in range(1, 9):
                crocket(k, trim, F(q * h * (1 - i / 9), y(mix(A[1], B[1], i / 9) + 1.1), 0.0), 0.32)
            buttress(F, q * (h + 0.3), 1.6, [(9.5, 2.0), (19.5, 1.5), (30.0, 1.0)], 5.0)
            c = F(q * (h + 0.2), 0, -0.9)
            k.turned(stone, [(1.35, y(0)), (1.3, y(34.5)), (1.5, y(34.8)), (1.5, y(35.4))], 8, (c[0], 0, c[2]), turn=math.pi / 8, angle=20)
            spire(k, trim, c[0], c[2], 1.3, y(35.4), y(45.6), 8, 7, 0.2)
            # Its two sides, over the aisles.
            G = facing(M + e * (a + upper) / 2, 18.7 + q * (h + 3.6), 0, q)
            flat(k, stone, G, -(a - upper) / 2, (a - upper) / 2, -1, eave_)
            window(aside(G, 0, 0.02), -2.2, 2.2, 18.0, eave_ - 0.4, 0, 1.6, 20.6, 25.4, 3)
            parapet(G, -(a - upper) / 2, (a - upper) / 2, eave_, 0.1, 1.2)
            R0, R1 = (18.7 + q * (h + 3.5), eave_ + 0.4), (18.7, ridge)
            k.poly(slate, *[(M + e * r, y(v), z) for r, z, v in ((a - 0.4, *R0), (0, *R0), (0, *R1), (a - 0.4, *R1))])
            flat(k, stone, F, *sorted((q * h, q * (h + 3.6))), -1, eave_, -0.02)
        rose(k, F, trim, glass, 1.5, y(38.4), 0.05, 6, 20)
        k.box(trim, (0.28, 2.6, 0.28), (0, y(ridge + 1.6), 0), F)
        k.box(trim, (1.5, 0.28, 0.28), (0, y(ridge + 3.0), 0), F)
        for i in range(12):
            k.box(iron, (0.5, 0.95, 0.08), (M + e * (2.0 + 1.75 * i), y(ridge - 0.1), 18.7), None, 0.3)
    # The round end over the altar, and the Lady Chapel beyond it.
    def rounded(cz, r, v0, v1, foot, spring, half, top, x=M, a0=-90, a1=90, n=5):
        for i in range(n):
            t0, t1 = (math.radians(90 - (a0 + (a1 - a0) * (i + q) / n)) for q in (0, 1))
            tm = (t0 + t1) / 2
            c = r * math.cos((t1 - t0) / 2)
            G = Frame((x + math.cos(tm) * c, 0, cz + math.sin(tm) * c), (-math.sin(tm), math.cos(tm)), (math.cos(tm), math.sin(tm)))
            h = r * abs(math.sin((t1 - t0) / 2))
            window(G, -h, h, v0, v1, 0, half, foot, spring, 2, n=6)
            gablet(k, trim, G, 0, half + 0.45, y(spring + half * 0.9), y(spring + half * 0.9 + 6.0), 0.05, 0.25, 4, 0.18)
            parapet(G, -h, h, v1, 0.1, 1.1)
            k.poly(slate, G(-h, y(v1 + 0.2)), G(h, y(v1 + 0.2)), (x, y(top), cz))
            for q in ([h] if i < n - 1 else [h, -h]) if i else [h, -h]:
                buttress(G, q, 0.9, [(v0 + (v1 - v0) * 0.55, 1.5), (v1 - 1.0, 0.9)], 6.2)
    rounded(47.0, 8.6, 14.0, 31.4, 20.6, 25.4, 1.25, ridge)
    for e in (-1, 1):
        L = Frame((M + e * 5.5, 0, 0), (0, e), (e, 0))
        for i in range(3):
            a, b = 58.8 + 5.7 * i, 58.8 + 5.7 * (i + 1)
            s0, s1 = sorted((e * a, e * b))
            window(L, s0, s1, -1, 17.6, (s0 + s1) / 2, 1.35, 4.6, 10.4, 2, n=8)
            parapet(L, s0, s1, 17.6, 0.05, 1.1)
            gablet(k, trim, L, (s0 + s1) / 2, 1.8, y(11.8), y(18.8), 0.05, 0.25, 4, 0.17)
            buttress(L, e * b, 0.95, [(6.0, 1.5), (15.0, 0.9)], 7.4)
        k.poly(slate, *[(M + e * r, y(v), z) for r, v, z in ((5.5, 17.8, 56.0), (5.5, 17.8, 75.9), (0, 26.6, 75.9), (0, 26.6, 56.0))])
        # (A small chapel beside it, under its own pointed roof.)
        k.turned(stone, [(3.0, y(-1)), (3.0, y(12.0)), (3.25, y(12.2)), (3.25, y(12.8))], 8, (M + e * 8.9, 0, 62.6), turn=math.pi / 8, angle=20)
        k.turned(slate, [(3.1, y(12.8)), (0.1, y(20.4))], 8, (M + e * 8.9, 0, 62.6), turn=math.pi / 8, angle=20)
    rounded(75.9, 5.5, -1.0, 17.6, 4.6, 10.4, 1.1, 26.6)
    return k.node("st-patricks", 6.0, 0.5, 12, True, True)


# The churchyard's mapped paths (m, in the church's own axes), which no grave stands on.
PATHS = (
    ((22.4, 27.9), (24, 23.7), (28.4, 22.2), (38.4, 16), (43.2, 10.8), (43.7, 7.4), (39.2, -7.8)), ((38.4, 16), (43.7, 21.2), (51.6, 25.4), (61.5, 25.2), (73.5, 22.1)),
    ((27.8, -7.3), (53.9, -9), (70.8, -12.4)), ((70.7, -11.8), (69.6, 4.7), (73.5, 22.1), (71.6, 29.5), (63.2, 40), (56, 42.2), (51.4, 42.4), (40.3, 40.7), (33.4, 35.5), (28.4, 22.2)),
    ((43.2, 10.8), (57.5, 9), (69.6, 4.7)), ((27.5, -20.8), (27.7, 0.3), (21.4, 5.6)), ((27.5, -20.8), (62.8, -22.9), (70.7, -11.8)),
    ((-23.1, 36.7), (-26.9, 38.4), (-30.6, 35), (-38.1, 2.9), (-34.6, -7.8), (-25.7, -11.6)), ((-25.8, 13.4), (-25.7, -11.6)), ((-36.8, 8.5), (-25.8, 13.4), (-20.9, 22.1), (-23.1, 36.7)),
)


def off_paths(x, z, room, paths=PATHS):
    for line in paths:
        for (ax, az), (bx, bz) in zip(line, line[1:]):
            dx, dz = bx - ax, bz - az
            t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)))
            if math.hypot(x - ax - dx * t, z - az - dz * t) < room:
                return False
    return True


# Half a headstone's outline: how wide, how high.
HEADSTONES = (
    ((1, 0), (1, 0.72), (0.72, 0.74), (0.6, 0.9), (0, 1.0)),
    ((1, 0), (1, 0.62), (0.7, 0.88), (0, 1.0)),
    ((1, 0), (1, 0.8), (0.55, 0.8), (0.4, 0.95), (0, 1.0)),
    ((1, 0), (0.97, 0.94), (0, 1.0)),
)


def graves(k, stones, seed, strips, paths, free, low=lambda x, z: 0.0, fill=0.66):
    """Rows of worn headstones, a few flat tombs among them. stones: old, grey and dark ones' materials; strips: ( x0, x1, z0, z1 ) of
    ground they stand in, off the paths and where `free( x, z )`; low: how high the ground is there."""
    old, grey, dark = stones
    dice = random.Random(seed)

    def headstone(x, z):
        m = dice.choice((old, old, old, grey, grey, dark))
        w, h, t, lean, turn = dice.uniform(0.28, 0.42), dice.uniform(0.75, 1.35), dice.uniform(0.05, 0.08), dice.uniform(-0.09, 0.09), dice.uniform(-0.12, 0.12)
        half = dice.choice(HEADSTONES)
        line = [(q * w, v * h) for q, v in half] + [(-q * w, v * h) for q, v in reversed(half[:-1])]
        c, n, up = math.cos(turn), math.sin(turn), low(x, z)
        at = lambda q, v, d: (x + q * c + (d + v * lean) * n, y(up + v - (0.3 if v == 0 else 0)), z - q * n + (d + v * lean) * c)  # noqa: E731
        front, back = [at(q, v, t) for q, v in line], [at(q, v, -t) for q, v in line]
        k.poly(m, *front)
        k.poly(m, *reversed(back))
        k.grid(m, [front, back], False, 50)

    for x0, x1, z0, z1 in strips:
        z = z0
        while z < z1:
            x = x0 + dice.uniform(0, 1.2)
            while x < x1:
                if dice.random() < fill and off_paths(x, z, 2.1, paths) and free(x, z):
                    if dice.random() < 0.07:                 # (A flat tomb on its box.)
                        k.box(dice.choice((grey, old)), (0.8, 0.75, 1.75), (x, y(low(x, z) - 0.2), z))
                        k.box(grey, (0.98, 0.12, 1.95), (x, y(low(x, z) + 0.55), z))
                    else:
                        headstone(x, z + dice.uniform(-0.35, 0.35))
                x += dice.uniform(1.7, 2.6)
            z += 3.7


def churchyard(k, brown):
    """Trinity's old burying ground, either side of the church: rows of worn headstones, a few flat tombs, the marble pyramid of the
    first treasurer's, a bronze in robes, a tall carved cross behind the church and the soldiers' monument by Broadway."""
    old, grey, dark = mat("ty_old", 0x8A6B58, 0.96), mat("ty_grey", 0x9D9C94, 0.95), mat("ty_dark", 0x5E5F60, 0.95)
    marble, green, granite = mat("ty_marble", 0xCFCBC0, 0.85), mat("ty_green", 0x6E9C88, 0.7, 0.1), mat("ty_granite", 0x7B7168, 0.9)
    graves(k, (old, grey, dark), 1697, ((29.5, 68.5, -19.5, 44.0), (-43.5, -27.5, -9.0, 44.0)), PATHS,
           lambda x, z: math.hypot(x + 43, z - 8) > 4.2 and math.hypot(x + 37, z - 42) > 3 and math.hypot(x - 66, z - 14) > 3.4)
    # The marble tomb by Rector Street: a panelled chest on a stone step, an urn at each corner, a pyramid on top.
    hx, hz = -43.0, 8.0
    k.box(granite, (3.7, 0.7, 4.3), (hx, y(-0.3), hz))
    k.box(marble, (2.9, 0.25, 3.5), (hx, y(0.4), hz))
    k.box(marble, (2.3, 1.5, 2.9), (hx, y(0.65), hz))
    k.box(marble, (2.9, 0.22, 3.5), (hx, y(2.15), hz))
    for i in (-1, 1):
        for j in (-1, 1):
            k.box(marble, (0.42, 1.5, 0.42), (hx + i * 1.06, y(0.65), hz + j * 1.36))
            k.turned(marble, [(0.2, y(2.37)), (0.1, y(2.55)), (0.32, y(2.95)), (0.33, y(3.1)), (0.12, y(3.2)), (0, y(3.5))], 8, (hx + i * 1.1, 0, hz + j * 1.4), angle=40)
    k.box(marble, (1.4, 3.4, 1.4), (hx, y(2.37), hz), None, 0.12)
    # The bronze in his robes, on a dark pedestal, facing Broadway.
    k.box(granite, (2.2, 0.8, 2.2), (-37.0, y(-0.2), 42.0))
    k.box(granite, (1.5, 2.0, 1.5), (-37.0, y(0.6), 42.0), None, 0.92)
    k.box(granite, (1.7, 0.22, 1.7), (-37.0, y(2.6), 42.0))
    statue(k, green, (-37.0, y(2.82), 42.0), 2.7, math.pi / 2)
    # The tall carved cross behind the church: a stepped foot, a shaft with figures in tiers, the cross.
    ax, az = 1.0, -26.5
    k.turned(grey, [(2.3, y(-0.4)), (2.3, y(0.35)), (1.7, y(0.35)), (1.7, y(0.8)), (1.1, y(1.0)), (0.9, y(2.2)), (1.05, y(2.4)), (0.62, y(2.6)), (0.5, y(8.6)), (0.8, y(8.9)), (0.5, y(9.2))], 8, (ax, 0, az), turn=math.pi / 8, angle=25)
    for v in (2.7, 4.8, 6.8):
        for i in range(4):
            t = TAU * i / 4
            k.box(grey, (0.42, 1.45, 0.42), (ax + math.cos(t) * 0.55, y(v), az + math.sin(t) * 0.55), None, 0.6)
    k.box(grey, (0.36, 2.4, 0.36), (ax, y(9.1), az))
    k.box(grey, (1.5, 0.36, 0.36), (ax, y(10.2), az))
    # The soldiers' monument: a stepped foot, four pointed openings under gables, a smaller stage over them, a spire.
    sx, sz = 76.0, 38.0
    for i, (w, v0, v1) in enumerate(((6.0, -0.4, 0.4), (5.0, 0.4, 0.9), (4.0, 0.9, 2.6))):
        k.box(brown, (w, v1 - v0, w), (sx, y(v0), sz))
    for w, v0, v1, tall in ((3.0, 2.6, 6.6, 2.4), (1.9, 7.4, 10.0, 1.7)):
        for i in range(4):
            t = TAU * i / 4
            ox, oz = round(math.cos(t)), round(math.sin(t))
            F = facing(sx + ox * w / 2, sz + oz * w / 2, ox, oz)
            pierce(k, brown, F, -w / 2, w / 2, y(v0), y(v1), 0, w * 0.27, y(v0 + 0.2), y(v1 - w * 0.62), "point", 0.35, dark, 8, (brown, 0.16, 0.1))
            gablet(k, brown, F, 0, w * 0.46, y(v1 - w * 0.2), y(v1 + tall * 0.55), 0.02, 0.2, 3, 0.14)
        for i in (-1, 1):
            for j in (-1, 1):
                spire(k, brown, sx + i * w * 0.54, sz + j * w * 0.54, w * 0.15, y(v1), y(v1 + tall), 4, 2, 0.13)
                k.box(brown, (w * 0.2, v1 - v0, w * 0.2), (sx + i * w * 0.54, y(v0), sz + j * w * 0.54))
        k.poly(brown, *[(sx + i * w / 2, y(v1), sz + j * w / 2) for i, j in ((-1, -1), (-1, 1), (1, 1), (1, -1))])
    k.box(brown, (1.95, 0.9, 1.95), (sx, y(6.55), sz))
    spire(k, brown, sx, sz, 1.05, y(10.0), y(16.5), 8, 6, 0.16)


def trinity_church():
    # Trinity Church of 1846 at the head of Wall Street: brown sandstone in the pointed style. One tower on Broadway, stepped
    # buttresses at its corners, a deep door under a carved parapet with a red window over it, a clock in a lozenge, a pair of
    # tall belfry windows, then a crown of openwork and an eight-sided spire 86 m high; behind it a nave with battlements and
    # pinnacles, and a chapel each side of the far end.
    k = Kit()
    stone, trim, deep = mat("tr_stone", 0xA88873, 0.94), mat("tr_trim", 0xB89882, 0.92), mat("tr_shade", 0x6F5546, 0.95)
    glass, slate, door = mat("tr_glass", 0x27262C, 0.25, 0.2), mat("tr_slate", 0x5E5F62, 0.85), mat("tr_door", 0x5A4636, 0.55, 0.35)
    red, face, gilt, iron = mat("tr_red", 0xB4403C, 0.35, 0.0), mat("tr_face", 0x3A2C25, 0.7), mat("tr_gilt", 0xC8A354, 0.4, 0.6), mat("tr_iron", 0x23282A, 0.6, 0.4)
    slab, bars, window, buttress, parapet, crowned, portal = pointed(k, stone, trim, deep, glass, door, 0.6)
    X, Zt, H = 3.1, 38.4, 5.3

    def battlement(F, s0, s1, v, high=1.3, d=0.12):
        """A notched parapet: a ledge under it, a low wall, a merlon every other step."""
        k.cornice(trim, F, s0, s1, [(0, y(v - 0.4)), (d + 0.18, y(v - 0.25)), (d + 0.18, y(v)), (d, y(v + 0.05)), (d, y(v + high * 0.55)), (-0.3, y(v + high * 0.55))], False)
        n = max(1, round((s1 - s0) / 1.9))
        w = (s1 - s0) / n
        for i in range(n):
            k.box(trim, (w * 0.55, high * 0.5, 0.5), (s0 + w * (i + 0.5), y(v + high * 0.5), d - 0.2), F)

    # ---- The tower.
    W, E, N, S_ = facing(X, Zt - H, 0, -1), facing(X, Zt + H, 0, 1), facing(X + H, Zt, 1, 0), facing(X - H, Zt, -1, 0)
    for F in (E, N, S_, W):
        front, back = F is E, F is W
        if front:
            portal(F, -H, H, 9.4, 0, 2.5, 4.3, 4, 1.45)
            # (The porch's own front: a low gable over its arch, an openwork rail up it, a pinnacle each side.)
            for e in (-1, 1):
                slab(stone, F, e * 3.35, 1.2, -1, 8.2, 0, 1.5, True)
                spire(k, trim, *(lambda c: (c[0], c[2]))(F(e * 3.35, 0, 0.85)), 0.55, y(8.2), y(12.2), 4, 5, 0.24)
                gablet(k, trim, F, e * 3.35, 0.7, y(7.0), y(9.2), 1.45, 0.12, 2, 0.16)
                line = [(e * 2.8, 7.2), (0, 9.2)]
                k.grid(trim, [[F(a, y(b + v), d) for a, b in line] for v, d in ((-0.35, 0.3), (-0.35, 1.45), (0.1, 1.55), (0.1, 0.3))][:: -e], False, 20)
                k.grid(trim, [[F(a, y(b + v), d) for a, b in line] for v, d in ((1.0, 0.6), (1.0, 1.1), (1.3, 1.1), (1.3, 0.6))][:: -e], False, 20)
                for i in range(6):
                    q = (i + 0.5) / 6
                    slab(trim, F, e * 2.8 * (1 - q), 0.16, mix(7.2, 9.2, q), mix(7.2, 9.2, q) + 1.1, 0.75, 0.95)
            top = heads("point", 0, 2.62, 4.3, 0, 12)
            k.grid(stone, [[F(a, y(v), 1.35) for a, v in top], [F(a, y(max(v, 9.0 - abs(a) * 0.72)), 1.35) for a, v in top]], False, 20)
            k.grid(trim, [[F(a, y(v), d) for a, v in top] for d in (1.35, 0.0)], False, 40)
            k.box(trim, (0.9, 1.9, 0.5), (0, y(9.6), 0.95), F)
            gablet(k, trim, F, 0, 0.6, y(11.3), y(12.6), 0.75, 0.4, 2, 0.16)
            statue(k, stone, F(0, y(9.9), 1.25), 1.35, None, False, "robe", 240)
            window(F, -H, H, 9.4, 22.6, 0, 1.75, 11.2, 16.6, 4, 0.8, lit=red)
            k.box(trim, (3.5, 0.22, 0.2), (0, y(14.2), -0.62), F)
            crowned(F, 0, 2.5, 16.6, 22.4, 0.05, (1.75, 16.6), 0.3, 8, 0.26, 0.0)
        else:
            flat(k, stone, F, -H, H, -1, 22.6)
            if not back:                                 # (A pair of saints in niches, each side.)
                for s in (-1.35, 1.35):
                    flat(k, deep, F, s - 0.6, s + 0.6, 12.2, 16.2, 0.02)
                    k.box(trim, (1.2, 0.9, 0.7), (s, y(11.4), 0.3), F, 1.15)
                    statue(k, trim, F(s, y(12.3), 0.36), 2.6, None, False, "robe" if s < 0 else "bless", 300)
                    gablet(k, trim, F, s, 0.8, y(15.4), y(18.0), 0.05, 0.6, 3, 0.18)
        # The clock, round in a square stood on its corner.
        flat(k, stone, F, -H, H, 22.6, 28.0)
        for r, d in ((2.35, 0.16), (1.95, 0.24)):
            k.poly(trim if r > 2 else deep, *[F(a * r, y(25.2 + b * r), d) for a, b in ((0, -1), (1, 0), (0, 1), (-1, 0))])
            k.grid(trim, [[F(a * r, y(25.2 + b * r), q) for a, b in ((0, -1), (1, 0), (0, 1), (-1, 0))] for q in (0, d)], True, 20)
        k.poly(face, *disc(F, 1.15, 0.3, 0, y(25.2), 20))
        k.grid(gilt, [disc(F, r, d, 0, y(25.2), 20) for r, d in ((1.35, 0.24), (1.35, 0.4), (1.15, 0.4), (1.15, 0.3))], True, 30)
        for i in range(12):
            t = TAU * i / 12
            k.poly(gilt, *[F(math.sin(t + w) * r, y(25.2) + math.cos(t + w) * r, 0.33) for r, w in ((0.84, -0.035), (0.84, 0.035), (1.06, 0.035), (1.06, -0.035))])
        for t, r in ((TAU * 0.84, 0.62), (TAU * 0.15, 0.95)):
            k.poly(gilt, *[F(math.sin(t) * a + math.cos(t) * b, y(25.2) + math.cos(t) * a - math.sin(t) * b, 0.36) for a, b in ((-0.12, -0.05), (-0.12, 0.05), (r, 0.03), (r, -0.03))])
        # The belfry's two tall openings, their sloping boards, a gable over each.
        for e in (-1, 1):
            a, b = sorted((0, e * H))
            pierce(k, stone, F, a, b, y(28.0), y(39.4), e * 1.55, 0.95, y(29.4), y(34.6), "point", 0.7, glass, 10, (trim, 0.26, 0.2))
            k.box(trim, (0.16, 6.8, 0.2), (e * 1.55, y(29.4), -0.5), F)
            for i in range(7):
                k.poly(deep, *[F(e * 1.55 + a_ * 0.93, y(29.7 + i * 0.75 + v), d) for a_, v, d in ((-1, 0, -0.35), (1, 0, -0.35), (1, 0.42, -0.62), (-1, 0.42, -0.62))])
            gablet(k, trim, F, e * 1.55, 1.35, y(35.6), y(39.2), 0.03, 0.2, 5, 0.22)
        for v in (9.4, 22.4, 28.0):
            if not (front and v < 20):
                k.cornice(trim, F, -H, H, [(0, y(v - 0.25)), (0.24, y(v - 0.1)), (0.24, y(v + 0.1)), (0, y(v + 0.45))], False)
        # The crown: a deep ledge, a rail of pierced stone, small gables on it.
        k.cornice(trim, F, -H - 0.2, H + 0.2, [(0, y(38.9)), (0.45, y(39.4)), (0.45, y(39.9)), (0.2, y(40.0))], False)
        parapet(F, -H + 0.8, H - 0.8, 40.0, 0.15, 2.0)
        for s in (-1.9, 0.0, 1.9):
            gablet(k, trim, F, s, 0.62, y(41.9), y(43.8 if s else 44.8), 0.05, 0.25, 3, 0.2)
        # Two buttresses at each corner, stepping in at every ledge.
        for e in (-1, 1):
            buttress(F, e * (H - 0.65), 1.35, [(9.0, 2.3), (21.6, 1.75), (30.0, 1.25), (37.6, 0.8)])
            for v, d in ((7.0, 2.3), (19.0, 1.75), (27.4, 1.25)):
                gablet(k, trim, F, e * (H - 0.65), 0.75, y(v - 1.6), y(v + 1.0), d - 0.1, 0.16, 2, 0.16)
    k.poly(deep, *[(X + a * H, y(40.0), Zt + b * H) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    for a in (-1, 1):
        for b in (-1, 1):
            c = (X + a * (H - 0.35), Zt + b * (H - 0.35))
            k.turned(stone, [(1.05, y(37.8)), (1.0, y(45.4)), (1.18, y(45.6)), (1.18, y(46.0))], 8, (c[0], 0, c[1]), turn=math.pi / 8, angle=20)
            spire(k, trim, c[0], c[1], 1.0, y(46.0), y(52.6), 8, 6, 0.24)
            # (A thin half arch from each corner's pinnacle to the spire.)
            p = [(mix(c[0], X + a * 2.3, q), y(v), mix(c[1], Zt + b * 2.3, q)) for q, v in ((0.1, 44.4), (0.4, 47.0), (0.8, 49.6), (1.0, 50.4))]
            k.pipe(trim, p, 0.24, 4, None, False)
    # The spire, eight-sided: leaves up its edges, tall gabled lights at its foot, smaller ones above, its cross.
    spin, base, foot, top = math.pi / 8, 3.95, 41.0, 82.6
    k.turned(stone, [(base, y(39.9)), (base, y(foot + 2.0)), (0.2, y(top))], 8, (X, 0, Zt), turn=spin, angle=20)
    slope = lambda v: base * (top - v) / (top - foot - 2.0)  # noqa: E731
    for i in range(8):
        t = spin + TAU * i / 8
        at = lambda v, o=0.0: (X + math.cos(t) * (slope(v) + o), y(v), Zt + math.sin(t) * (slope(v) + o))  # noqa: E731, B023
        k.pipe(trim, [at(foot + 2.0, 0.04), at(top - 0.6, 0.04)], [0.17, 0.08], 3, None, False, 1.0, 179)
        for j in range(1, 17):
            v = foot + 2.0 + 38.0 * j / 17
            crocket(k, trim, at(v, 0.18), 0.32 * (1 - 0.5 * j / 17))
        t += TAU / 16
        for v0, v1, w in ((43.4, 48.6, 0.78), (54.0, 57.4, 0.5)) if i % 2 == 0 else ((46.8, 50.6, 0.55), (62.0, 64.8, 0.36)):
            r = slope(v0) * math.cos(math.pi / 8)
            G = Frame((X + math.cos(t) * (r - 0.25), 0, Zt + math.sin(t) * (r - 0.25)), (-math.sin(t), math.cos(t)), (math.cos(t), math.sin(t)))
            pierce(k, trim, G, -w, w, y(v0), y(mix(v0, v1, 0.7)), 0, w * 0.55, y(v0 + 0.3), y(mix(v0, v1, 0.45)), "point", 0.3, glass, 6, None, 0.55)
            gablet(k, trim, G, 0, w * 1.15, y(mix(v0, v1, 0.62)), y(v1), 0.0, 0.62, 3, 0.17)
            for e in (-1, 1):
                k.poly(trim, *[G(e * w, y(v), d) for v, d in (((v0, -0.6), (v0, 0.55), (mix(v0, v1, 0.7), 0.55), (mix(v0, v1, 0.7), -0.9)))][:: e])
    k.turned(trim, [(0.12, y(top - 0.6)), (0.5, y(top - 0.2)), (0.2, y(top + 0.1)), (0.6, y(top + 0.6)), (0.1, y(top + 1.1))], 8, (X, 0, Zt), angle=50)
    k.box(gilt, (0.14, 2.6, 0.14), (X, y(top + 1.0), Zt))
    k.box(gilt, (1.3, 0.14, 0.14), (X, y(top + 2.6), Zt))

    # ---- The nave: aisles under battlements, the higher wall between their roofs, pinnacles all along.
    x0, x1, low, high = -9.5, 15.6, 11.2, 18.6
    z0, z1, many = -7.3, 33.1, 7
    for e, x, u in ((-1, x0, -3.4), (1, x1, 9.6)):
        L, U = facing(x, 0, e, 0), facing(u, 0, e, 0)
        for i in range(many):
            a, b = sorted((e * mix(z0, z1, i / many), e * mix(z0, z1, (i + 1) / many)))
            c = (a + b) / 2
            window(L, a, b, -1, low, c, 1.35, 3.0, 6.6, 3, 0.6, n=8)
            battlement(L, a, b, low)
            window(U, a, b, low + 2.4, high, c, 1.1, low + 3.6, 16.2, 2, 0.45, n=6)
            battlement(U, a, b, high, 1.2)
        for i in range(many + 1):
            s = e * mix(z0, z1, i / many)
            buttress(L, s, 1.1, [(3.6, 1.9), (8.4, 1.4), (12.6, 0.9)], 6.6)
            c = U(s, 0, 0.1)
            k.box(trim, (0.7, 3.2, 0.7), (c[0], y(high - 1.2), c[2]))
            spire(k, trim, c[0], c[2], 0.38, y(high + 2.0), y(high + 5.6), 4, 4, 0.18)
        k.cornice(trim, L, *sorted((e * z0, e * z1)), [(0, y(1.6)), (0.26, y(1.6)), (0.26, y(1.9)), (0, y(2.3))], False)
        k.poly(slate, (x, y(low), z0), (x, y(low), z1), (u, y(low + 2.6), z1), (u, y(low + 2.6), z0))
        # Its end walls on Broadway, beside the tower: a window, a turret at the corner.
        G = facing((x + (X + e * H)) / 2, z1, 0, 1)
        h = abs(x - (X + e * H)) / 2
        window(G, -h, h, -1, low, 0, 1.1, 3.2, 6.6, 2, 0.6, n=8)
        battlement(G, -h, h, low)
        flat(k, stone, facing((u + X) / 2, z1 - 0.1, 0, 1), -abs(u - X) / 2, abs(u - X) / 2, low, high)
        flat(k, stone, facing((x + u) / 2, z0, 0, -1), -abs(x - u) / 2, abs(x - u) / 2, -1, low)
        k.turned(stone, [(1.15, y(-1)), (1.1, y(14.6)), (1.3, y(14.8)), (1.3, y(15.3))], 8, (x, 0, z1), turn=math.pi / 8, angle=20)
        spire(k, trim, x, z1, 1.05, y(15.3), y(21.6), 8, 6, 0.24)
        k.poly(slate, (u, y(high + 0.4), -12.0), (u, y(high + 0.4), z1), (X, y(25.4), z1), (X, y(25.4), -12.0))
        k.poly(stone, *[(q, y(v), z1) for q, v in ((u, high), (X, high), (X, 25.6))][:: e])
        flat(k, stone, facing(u, (z0 - 12.0) / 2, e, 0), -abs(z0 + 12.0) / 2, abs(z0 + 12.0) / 2, -1, high)
    # The far end: the great window over the altar, a gable, its cross.
    B = facing(X, -12.0, 0, -1)
    window(B, -6.5, 6.5, -1, high, 0, 3.4, 6.0, 11.4, 6, 0.8)
    k.poly(stone, B(-6.5, y(high), 0), B(6.5, y(high), 0), B(0, y(25.8), 0))
    for e in (-1, 1):
        buttress(B, e * 6.3, 1.4, [(6.0, 1.9), (15.0, 1.3), (20.0, 0.8)], 7.0)
        k.grid(trim, [[B(a, y(v + q), d) for a, v in ((e * 6.8, high), (0, 25.8))] for q, d in ((0, 0.3), (0.5, 0.3), (0.5, -0.3))][:: -e], False, 20)
    k.box(trim, (0.25, 2.0, 0.25), (0, y(26.0), 0), B)
    k.box(trim, (1.2, 0.25, 0.25), (0, y(27.1), 0), B)
    # The two chapels beside the far end, each under its own gable, windows down their sides.
    for a, b, c, d, v, r in ((14.5, 21.5, -15.1, 9.9, 9.4, 15.6), (-22.5, -9.0, -16.8, 9.3, 9.4, 17.6)):
        m, h, e = (a + b) / 2, (b - a) / 2, 1 if a > 0 else -1
        for z, q in ((c, -1), (d, 1)):
            G = facing(m, z, 0, q)
            window(G, -h, h, -1, v, 0, min(1.6, h * 0.42), 2.8, 6.2, 3, 0.6, n=8)
            k.poly(stone, G(-h, y(v), 0), G(h, y(v), 0), G(0, y(r), 0))
            for p in (-1, 1):
                k.grid(trim, [[G(s, y(w + o), t) for s, w in ((p * (h + 0.3), v - 0.2), (0, r))] for o, t in ((0, 0.25), (0.45, 0.25), (0.45, -0.3))][:: -p], False, 20)
                buttress(G, p * (h - 0.3), 0.9, [(4.0, 1.4), (8.0, 0.8)], 5.2)
            crocket(k, trim, G(0, y(r + 0.9), 0), 0.45)
        I = facing(a if e > 0 else b, (c + d) / 2, -e, 0)
        flat(k, stone, I, -(d - c) / 2, (d - c) / 2, -1, v)
        G = facing(b if e > 0 else a, (c + d) / 2, e, 0)
        w = d - c
        for i in range(5):
            p, q = -w / 2 + w * i / 5, -w / 2 + w * (i + 1) / 5
            window(G, p, q, -1, v, (p + q) / 2, 1.0, 3.0, 6.0, 2, 0.5, n=8)
            battlement(G, p, q, v, 1.1)
            if i:
                buttress(G, p, 0.9, [(4.0, 1.5), (8.6, 0.9)], 4.8)
        for s0, s1 in ((a, m), (b, m)):
            k.poly(slate, (s0, y(v), c), (s0, y(v), d), (s1, y(r - 0.1), d), (s1, y(r - 0.1), c))
    # The iron fence along Broadway, on its low wall, from Rector Street to the far end of the churchyard, open at the doors.
    for a, b, out in ((-80.5, -16.6, 2.4), (-13.8, -4.4, 0), (4.4, 12.2, 0), (15.0, 47.5, 2.4)):
        F = facing(X, Zt + H + 3.4 + out, 0, 1)
        k.box(trim, (abs(b - a), 0.6, 0.5), ((a + b) / 2, y(-0.1), 0), F)
        k.box(iron, (abs(b - a), 0.07, 0.07), ((a + b) / 2, y(0.75), 0), F)
        k.box(iron, (abs(b - a), 0.07, 0.07), ((a + b) / 2, y(1.9), 0), F)
        n = round((b - a) / 0.36)
        for i in range(n + 1):
            s = mix(a, b, i / n)
            k.grid(iron, [[F(s + q, y(v), d) for v in (0.5, 2.05)] for q, d in ((-0.03, -0.02), (0.03, -0.02), (0, 0.03))], True, 179)
            k.add(iron, [F(s - 0.05, y(2.05), 0), F(s + 0.05, y(2.05), 0), F(s, y(2.3), 0)], [(0, 1, 2)])
        for i in range(max(1, round((b - a) / 5.2)) + 1):
            s = mix(a, b, i / max(1, round((b - a) / 5.2)))
            k.box(iron, (0.24, 2.3, 0.24), (s, y(0.5), 0), F)
            k.ball(iron, 0.19, F(s, y(2.95), 0), (1, 1, 1), 6, 4)
    churchyard(k, trim)
    for i in range(3):
        k.box(mat("sp_pave", 0xB4AFA5, 0.95), (7.4 + 0.8 * i, 0.2, 3.0 + 0.45 * i), (X, y(0.4 - 0.2 * i), Zt + H + 1.4 + 0.22 * i))
    return k.node("trinity-church", 6.0, 0.5, 12, True, True)

"""The smallpox hospital on Roosevelt Island (James Renwick, 1856; its two wings 1904), empty since the 1950s: walls of grey stone with
nothing behind their windows, battlements, and ivy over half of it. For City Drive: new-york.py makes it.
Metres, y up, +x toward the river's Manhattan side (its front), +z toward the north; from photos anyone may look at, its outline the open map's.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import mat  # noqa: E402
from mason import Frame, Kit, mix  # noqa: E402
from new_york_midtown import y  # noqa: E402

THICK, FOOT = 0.62, -0.7
# Its three floors' windows: sill, where the head starts, and its point ( the same: square ).
ROWS = ((0.85, 2.75, 2.75), (3.75, 6.15, 6.15), (7.15, 8.85, 9.75))


def pierced(k, F, long, top, holes, faces, thick=THICK, step=1.6, out=0.0):
    """A wall with holes right through it. top: how high it is at s; holes: [ s, half, ( sill, spring, point ) ... ]; faces: its outside, its inside, the holes' sides."""
    face, back, side = faces
    spans, at = [], 0.0
    for s, half, *rows in sorted(holes):
        spans += [(at, s - half, None), (s - half, s + half, rows)]
        at = s + half
    spans.append((at, long, None))
    for a, b, rows in spans:
        if b - a < 0.01:
            continue
        cuts = [mix(a, b, i / n) for n in [1 if rows else max(1, math.ceil((b - a) / step))] for i in range(n + 1)]
        for s0, s1 in zip(cuts, cuts[1:]):
            t0, t1 = top(s0 + 1e-3), top(s1 - 1e-3)
            low = FOOT
            for sill, spring, point in rows or ():
                if sill > min(t0, t1) - 0.3:
                    break
                for m, d in ((face, out), (back, -thick)):
                    k.poly(m, F(s0, y(low), d), F(s1, y(low), d), F(s1, y(sill), d), F(s0, y(sill), d))
                k.poly(side, F(s0, y(sill), out), F(s1, y(sill), out), F(s1, y(sill), -thick), F(s0, y(sill), -thick))
                high, mid = min(point, t0 - 0.05, t1 - 0.05), (s0 + s1) / 2
                spring = min(spring, high)
                for s in (s0, s1):
                    k.poly(side, F(s, y(sill), out), F(s, y(spring), out), F(s, y(spring), -thick), F(s, y(sill), -thick))
                    if high > spring:
                        k.poly(side, F(s, y(spring), out), F(mid, y(high), out), F(mid, y(high), -thick), F(s, y(spring), -thick))
                        for m, d in ((face, out), (back, -thick)):
                            k.poly(m, F(s, y(spring), d), F(mid, y(high), d), F(s, y(high), d))
                if high <= spring:
                    k.poly(side, F(s0, y(high), out), F(s1, y(high), out), F(s1, y(high), -thick), F(s0, y(high), -thick))
                low = high
            for m, d in ((face, out), (back, -thick)):
                k.poly(m, F(s0, y(low), d), F(s1, y(low), d), F(s1, y(t1), d), F(s0, y(t0), d))
            k.poly(side, F(s0, y(t0), out), F(s1, y(t1), out), F(s1, y(t1), -thick), F(s0, y(t0), -thick))
    for s in (0.0, long):
        k.poly(side, F(s, y(FOOT), out), F(s, y(top(s)), out), F(s, y(top(s)), -thick), F(s, y(FOOT), -thick))


def smallpox_hospital():
    k, rnd = Kit(), random.Random(1856)
    stone, trim, dark = mat("sh_stone", 0x9C9A92, 0.93), mat("sh_trim", 0x85827A, 0.93), mat("sh_base", 0x6F6D68, 0.94)
    brick, sides = mat("sh_brick", 0x8C5444, 0.95), mat("sh_shade", 0x7B776E, 0.95)
    iron, steel, mesh = mat("sh_black", 0x1C1D1F, 0.6, 0.3), mat("sh_steel", 0x8E9498, 0.5, 0.35), mat("sh_mesh", 0x4C4F50, 0.7)
    under = mat("sh_ivy_leaf", 0x2F4D22, 0.95)
    leaves = [mat("sh_ivy%d_leaf" % i, c, 0.9) for i, c in enumerate((0x4C7A2C, 0x5F8F35, 0x3C6526))]
    bark = mat("sh_bark", 0x4A3D30, 0.95)
    walls = (stone, brick, sides)
    ivied = []

    def noise(a, b, seed):
        """Smooth chance, 0 to 1, at a spot."""
        i, j = math.floor(a), math.floor(b)
        u, v = a - i, b - j
        u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v)
        c = lambda p, q: random.Random(p * 7919 + q * 104729 + seed * 1299709).random()  # noqa: E731
        return mix(mix(c(i, j), c(i + 1, j), u), mix(c(i, j + 1), c(i + 1, j + 1), u), v)

    def ivy(F, long, top, holes, much, seed, d=0.0):
        """Ivy up a wall from the ground, higher here than there: a dark mat with leaves standing off it, seldom across a window."""
        step = 0.5
        for i in range(int(long / step)):
            s = (i + 0.5) * step
            high, run = top(s), None
            will = much(s) if callable(much) else much
            off = d(s) if callable(d) else d
            rows = int(high / step) + 1
            for j in range(rows + 1):
                v = j * step
                h = v + step / 2
                far = noise(s / 3.3, 0.4, seed) * 0.66 + noise(s / 1.2, v / 2.4, seed + 7) * 0.34
                reach = min(1.0, max(0.0, (will + 0.14 - far) / 0.24)) * (high + 0.3)
                on = j < rows and v < reach
                if on and noise(s / 1.4, v / 1.4, seed + 3) < 0.8:
                    on = not any(abs(s - q) < half + 0.1 and any(sill - 0.1 < h < point - (0.0 if spring == point else abs(s - q) / half * (point - spring)) for sill, spring, point in rows_) for q, half, *rows_ in holes)
                if on and run is None:
                    run = v
                if not on and run is not None:
                    k.poly(under, F(s - 0.28, y(run - 0.05), off + 0.07), F(s + 0.28, y(run - 0.05), off + 0.07), F(s + 0.28, y(v + 0.05), off + 0.07), F(s - 0.28, y(v + 0.05), off + 0.07))
                    run = None
                for _ in range(2 if on else 0):
                    q, w, r = s + rnd.uniform(-0.27, 0.27), h + rnd.uniform(-0.27, 0.27), rnd.uniform(0.17, 0.29)
                    lean, turn = rnd.uniform(0.04, 0.2), rnd.uniform(-0.6, 0.6)
                    c, z = math.cos(turn) * r, math.sin(turn) * r
                    k.poly(leaves[rnd.choice((0, 0, 1, 1, 2))], F(q - c, y(w - z), off + 0.12), F(q + z, y(w - c * 1.1), off + 0.12 + lean), F(q + c, y(w + z), off + 0.14), F(q - z, y(w + c), off + 0.1))

    def battlement(F, a, b, v, d=0.3, tall=0.55):
        """A battlement on corbels from a to b, its shelf at v."""
        k.box(trim, (b - a, 0.62, THICK + d), ((a + b) / 2, y(v), (d - THICK) / 2), F)
        n = max(2, round((b - a) / 0.62))
        for i in range(n):
            s = mix(a, b, (i + 0.5) / n)
            k.box(dark, (0.24, 0.5, d), (s, y(v - 0.5), d / 2), F, 1.0)
        n = max(2, round((b - a) / 1.25))
        for i in range(n):
            s = mix(a, b, (i + 0.5) / n)
            k.box(trim, ((b - a) / n * 0.62, tall + rnd.uniform(-0.06, 0.04), THICK + d), (s, y(v + 0.62), (d - THICK) / 2), F)

    def hood(F, s, half, spring, point, d=0.0):
        """The stones round a pointed window's head."""
        for e in (-1, 1):
            k.grid(trim, [[F(s + e * (half + g), y(spring - 0.25), d + o) for g, o in ((0, 0.0), (0, 0.09), (0.24, 0.09), (0.24, 0.0))],
                          [F(s + e * (half + g), y(spring), d + o) for g, o in ((0, 0.0), (0, 0.09), (0.24, 0.09), (0.24, 0.0))],
                          [F(s, y(point + g * 1.25), d + o) for g, o in ((0, 0.0), (0, 0.09), (0.24, 0.09), (0.24, 0.0))]], angle=20)

    def bars(F, s, half, v0, v1, d=-0.12):
        """The wire screen in a window of the lowest floor."""
        for i in range(7):
            k.box(mesh, (0.025, v1 - v0, 0.025), (s + mix(-half, half, i / 6), y(v0), d), F)
        for i in range(8):
            k.box(mesh, (half * 2, 0.025, 0.025), (s, y(mix(v0, v1, i / 7)), d), F)

    def dress(F, holes, out=0.0, screens=True):
        for s, half, *rows in holes:
            for sill, spring, point in rows:
                k.box(trim, (half * 2 + 0.3, 0.16, 0.16), (s, y(sill - 0.16), out + 0.05), F)
                if point > spring:
                    hood(F, s, half, spring, point, out)
                elif screens and sill < 1.5:
                    bars(F, s, half, sill, spring, out - 0.14)

    # The old house: its front ( x 6.75, from z 14 to -14 as one looks at it ), nine windows wide, the three in the middle and one at each end a little forward.
    TOP = 11.0
    F, long = Frame((6.75, 0, 14.0), (0, -1), (1, 0)), 28.0
    pitch, half = long / 9, 0.62
    bays = [pitch * (i + 0.5) for i in range(9)]
    plain = [[s, half, *ROWS] for i, s in enumerate(bays) if i != 4]
    middle = [bays[4], 0.95, (0.0, 2.2, 3.0), (4.85, 6.35, 6.35)]
    crown = [bays[4], 0.62, ROWS[2]]
    worn = lambda s: TOP + (0.0 if s < 24.5 else -0.35 * (noise(s / 0.7, 3, 5) * 2))  # noqa: E731
    parts = [(0.0, pitch, 0.28), (pitch, pitch * 3, 0.0), (pitch * 3, pitch * 6, 0.32), (pitch * 6, pitch * 8, 0.0), (pitch * 8, long, 0.28)]
    for a, b, out in parts:
        G = Frame(F(a, 0, 0)[:3], F.t, F.n)
        inside = [[s - a, h, *rows] for s, h, *rows in plain if a < s < b]
        if a < bays[4] < b:                                         # (The middle: a door, a broad window, a narrow pointed one.)
            for q0, q1, hs in ((0.0, pitch, inside[:1]), (pitch, pitch * 2, None), (pitch * 2, pitch * 3, inside[1:])):
                H = Frame(G(q0, 0, 0)[:3], F.t, F.n)
                if hs is None:
                    pierced(k, H, pitch, lambda s: 6.75, [[pitch / 2, 0.95, *middle[2:]]], walls, out=out)
                    pierced(k, Frame((H.o[0], 6.75 - FOOT, H.o[2]), H.t, H.n), pitch, lambda s: 0.0 + TOP - 6.75 + FOOT, [[pitch / 2, 0.62, tuple(v - 6.75 + FOOT for v in ROWS[2])]], walls, out=out)
                else:
                    pierced(k, H, pitch, lambda s: TOP, [[s - q0, *r] for s, *r in hs], walls, out=out)
        else:
            pierced(k, G, b - a, lambda s, a=a: worn(s + a), inside, walls, out=out)
        dress(G, inside, out)
        k.box(dark, (b - a + 0.12, 0.5, 0.2), ((b - a) / 2, y(FOOT + 0.3), out + 0.06), G)
        if out:
            battlement(G, -0.12, b - a + 0.12, TOP - 0.1, out + 0.34)
        else:
            k.box(trim, (b - a, 0.32, 0.34), ((b - a) / 2, y(TOP - 0.4), 0.08), G)
        for v in (3.3, 6.75):
            k.box(trim, (b - a, 0.13, 0.12), ((b - a) / 2, y(v), out + 0.03), G)
    dress(F, [crown], 0.32)
    # The stone lantern over the middle: a shaft on two brackets, a blind arch in it, battlements, a gabled top and its finial.
    S = bays[4]
    k.box(stone, (2.9, 4.3, 1.5), (S, y(10.15), 0.12), F)
    for e in (-1, 1):
        for i, (w, h) in enumerate(((0.95, 0.4), (0.75, 0.35), (0.5, 0.3))):
            k.box(dark, (w, h, 0.95 - i * 0.24), (S + e * 1.15, y(10.15 - 0.4 - i * 0.35), 0.5), F)
    k.grid(trim, [[F(S + math.cos(a) * r, y(12.6 + math.sin(a) * r * 1.35), 0.95) for a in [math.pi * i / 12 for i in range(13)]] for r in (0.92, 0.6)], angle=20)
    k.poly(dark, *[F(S + p * 0.6, y(12.6 + q), 0.9) for p, q in ((-1, -1.35), (1, -1.35), (1, 0.0), (0.72, 0.5), (0, 0.85), (-0.72, 0.5), (-1, 0.0))])
    for e in (-1, 1):
        k.box(trim, (0.32, 1.35, 0.14), (S + e * 0.76, y(11.25), 0.93), F)
    k.box(trim, (3.4, 0.5, 2.0), (S, y(14.45), 0.12), F)
    for i in range(6):
        k.box(dark, (0.2, 0.36, 0.3), (S - 1.3 + i * 0.52, y(14.1), 1.0), F)
    for sx in (-1, 0, 1):
        for d in (-0.72, 0.96):
            k.box(trim, (0.66, 0.5, 0.3), (S + sx * 1.35, y(14.95), d), F)
    for e in (-1, 1):
        k.box(trim, (0.3, 0.5, 0.6), (S + e * 1.53, y(14.95), 0.12), F)
    lamp = [(-0.95, 14.95), (0.95, 14.95), (0.95, 15.9), (0.0, 17.3), (-0.95, 15.9)]
    for d in (0.78, -0.55):
        k.poly(stone, *[F(S + a, y(b), d) for a, b in lamp])
    for (a, b), (c, e) in zip(lamp[1:], lamp[2:] + lamp[:1]):
        k.poly(trim, F(S + a, y(b), 0.78), F(S + c, y(e), 0.78), F(S + c, y(e), -0.55), F(S + a, y(b), -0.55))
    k.poly(iron, *[F(S + a, y(b), 0.8) for a, b in ((-0.3, 15.05), (0.3, 15.05), (0.3, 15.85), (0.0, 16.35), (-0.3, 15.85))])
    k.turned(trim, [(0.24, 17.2), (0.16, 17.6), (0.42, 17.85), (0.45, 18.0), (0.16, 18.2), (0.13, 18.45), (0.24, 18.65), (0.0, 19.1)], 8, at=(F(S, 0, 0.1)[0], y(0), F(S, 0, 0.1)[2]))
    # Its porch: three open sides of stone, corbels, broken battlements with a gable among them, and a wire gate.
    P, L = Frame(F(S, 0, 0.32)[:3], F.t, F.n), 1.75
    for a, b, wide in (((-2.0, 0.0), (-1.35, L), 0.42), ((-1.35, L), (1.35, L), 1.0), ((1.35, L), (2.0, 0.0), 0.42)):
        long_ = math.dist(a, b)
        u = ((b[0] - a[0]) / long_, (b[1] - a[1]) / long_)
        t = (F.t[0] * u[0] + F.n[0] * u[1], F.t[1] * u[0] + F.n[1] * u[1])
        o = P(a[0], 0, a[1])
        # (Facing out: to the left of the way it runs, seen from over it.)
        n = (F.n[0] * u[0] - F.t[0] * u[1], F.n[1] * u[0] - F.t[1] * u[1])
        Q = Frame(o[:3], t, n)
        pierced(k, Q, long_, lambda s: 3.55, [[long_ / 2, wide, (0.0 if wide > 0.9 else 0.95, 2.15, 2.95 if wide > 0.9 else 2.6)]], (stone, sides, sides), 0.34)
        k.box(trim, (long_ + 0.35, 0.4, 0.55), (long_ / 2, y(3.55), 0.05), Q)
        for i in range(round(long_ / 0.5)):
            k.box(dark, (0.22, 0.34, 0.24), ((i + 0.5) * long_ / round(long_ / 0.5), y(3.22), 0.14), Q)
        for i in range(max(1, round(long_ / 0.95))):
            if (wide > 0.9 and i == 1) or rnd.random() < 0.15:
                continue
            k.box(trim, (0.52, rnd.uniform(0.3, 0.45), 0.45), ((i + 0.5) * long_ / max(1, round(long_ / 0.95)), y(3.95), 0.05), Q)
        if wide > 0.9:
            k.poly(trim, Q(long_ / 2 - 0.75, y(3.95), 0.2), Q(long_ / 2 + 0.75, y(3.95), 0.2), Q(long_ / 2, y(4.6), 0.2))
            k.poly(trim, Q(long_ / 2 - 0.75, y(3.95), -0.1), Q(long_ / 2 + 0.75, y(3.95), -0.1), Q(long_ / 2, y(4.6), -0.1))
            for e in (-1, 1):
                k.box(steel, (0.07, 3.0, 0.07), (long_ / 2 + e * 1.12, y(0), 0.42), Q)
                k.box(steel, (0.05, 2.9, 0.05), (long_ / 2 + e * 0.05, y(0), 0.42), Q)
                for i in range(6):
                    k.box(mesh, (0.02, 2.8, 0.02), (long_ / 2 + e * (0.22 + i * 0.16), y(0.05), 0.42), Q)
                for i in range(8):
                    k.box(mesh, (1.05, 0.02, 0.02), (long_ / 2 + e * 0.58, y(0.1 + i * 0.39), 0.42), Q)
    k.poly(sides, *[P(a, y(3.5), b) for a, b in ((-2.0, 0.0), (-1.35, L), (1.35, L), (2.0, 0.0))])
    ivied.append((F, 28.0, lambda s: TOP - 0.2 if not 11.6 < s < 17.4 else 9.0 if s < 12.6 or s > 16.4 else 0.0, plain + [[S, 1.9, (0.0, 11.0, 11.0)]], lambda s: 0.7 if s < 11.0 else 0.56 if s > 17.4 else 0.36, 11, lambda s: next(out for a, b, out in parts if a <= s <= b)))

    # Its back, much of it down; and brick cross walls inside with their doorways, open to the sky.
    ragged = lambda seed, high, low: lambda s: mix(low, high, noise(s / 2.6, 1.5, seed) * 0.65 + noise(s / 0.8, 4.5, seed) * 0.35)  # noqa: E731
    R = Frame((-6.8, 0, -14.2), (0, 1), (-1, 0))
    back = [[s, half, *ROWS] for s in bays]
    pierced(k, R, 28.2, ragged(3, 12.2, 6.2), back, walls, step=0.8)
    dress(R, back, screens=False)
    ivied.append((R, 28.2, ragged(3, 12.2, 6.2), back, 0.4, 23, 0.0))
    for z, seed in ((4.9, 41), (-4.9, 43)):
        W = Frame((6.1, 0, z), (-1, 0), (0, 1 if z > 0 else -1))
        pierced(k, W, 12.3, ragged(seed, 10.8, 4.5), [[3.0, 0.55, (0.0, 2.3, 2.3), (3.7, 5.9, 5.9)], [8.8, 0.6, (0.0, 2.3, 2.3)]], (brick, brick, brick), 0.4, step=0.7)
    for x, z, h in ((-2.0, 4.7, 13.0), (1.5, -4.7, 12.6)):
        k.box(brick, (1.5, h, 0.8), (x, y(0), z), None)

    # The two wings, longer than the house is deep: 33.5 m by 11, their ends to the river with a stone bay between two windows.
    wing = [[1.75, 0.6, *ROWS], [5.5, 0.6, (0.85, 2.75, 2.75), (4.6, 6.0, 6.0), ROWS[2]], [9.25, 0.6, *ROWS]]
    rim = 11.9
    for side in (1, -1):
        z0, z1 = side * 13.95, side * 24.95
        whole = side > 0
        # (Its ends: seen from outside, left to right.)
        for x, out in ((13.1, 1), (-20.1, -1)):
            left = max(z0, z1) if out > 0 else min(z0, z1)
            E_ = Frame((x, 0, left), (0, -out), (out, 0))
            level = lambda s: rim  # noqa: E731
            pierced(k, E_, 11.0, level, wing, walls)
            dress(E_, wing)
            k.box(dark, (11.1, 0.55, 0.2), (5.5, y(FOOT + 0.3), 0.05), E_)
            k.box(trim, (11.0, 0.3, 0.5), (5.5, y(rim - 0.1), -0.15), E_)
            for a, b in ((-0.1, 1.0), (10.0, 11.1)):
                battlement(E_, a, b, rim - 0.45, 0.3, 0.3)
            # The bay: five sides on a moulded foot, stone posts between open windows, a little battlement.
            turn = [(-1.45, 0.0), (-0.95, 0.85), (0.95, 0.85), (1.45, 0.0)]
            ringed = lambda r, v, E_=E_: [E_(5.5 + a * r, y(v), max(0.02, b * r)) for a, b in turn]  # noqa: E731
            k.grid(trim, [ringed(0.35, 3.05), ringed(0.62, 3.35), ringed(0.7, 3.4), ringed(0.95, 3.7), ringed(1.08, 3.75), ringed(1.08, 3.95), ringed(1.0, 4.0), ringed(1.0, 4.75), ringed(1.06, 4.8), ringed(1.06, 4.92), ringed(0.98, 4.95)], angle=20)
            k.poly(sides, *ringed(0.98, 4.95))
            for a, b in turn + [(0.0, 0.85)]:
                k.box(stone, (0.24, 2.05, 0.24), (5.5 + a * 0.95, y(4.95), max(0.1, b * 0.95)), E_)
            k.grid(trim, [ringed(0.92, 6.95), ringed(1.06, 7.0), ringed(1.14, 7.3), ringed(1.14, 7.62), ringed(0.92, 7.62), ringed(0.92, 6.95)], angle=20)
            k.poly(trim, *ringed(0.95, 7.45))
            for (a, b), (c, d) in zip(turn, turn[1:]):
                for q in ((0.25, 0.75) if a * c > 0 else (0.12, 0.5, 0.88)):
                    k.box(trim, (0.34, 0.3, 0.26), (5.5 + mix(a, c, q) * 1.05, y(7.6), max(0.08, mix(b, d, q) * 1.05)), E_)
            if out > 0:
                # Steel frames propping the windows to each side of it.
                for s in (1.75, 9.25):
                    for e in (-0.95, 0.95):
                        k.pipe(steel, [E_(s + e, y(3.4), 0.4), E_(s + e, y(10.6), 0.4)], 0.06, 5)
                    for i in range(5):
                        v = 3.6 + i * 1.7
                        k.pipe(steel, [E_(s - 0.95, y(v), 0.4), E_(s + 0.95, y(v), 0.4)], 0.045, 4)
                        if i < 4:
                            k.pipe(steel, [E_(s - 0.95 * (-1) ** i, y(v), 0.4), E_(s + 0.95 * (-1) ** i, y(v + 1.7), 0.4)], 0.04, 4)
                            for e in (-0.95, 0.95):
                                k.pipe(steel, [E_(s + e, y(v), 0.4), E_(s + e, y(v), 0.0)], 0.03, 4)
            ivied.append((E_, 11.0, level, wing + [[5.5, 1.6, (3.0, 8.0, 8.0)]], (0.3 if whole else 0.5), 31 + out + side * 3, 0.0))
        # Its long side away from the house: ten windows, the middle four under a battlement.
        A = Frame((13.1 if side > 0 else -20.1, 0, z1), (-side, 0), (0, side))
        many = [[1.75 + i * 3.32, 0.6, *ROWS] for i in range(10)]
        pierced(k, A, 33.2, lambda s: rim, many, walls)
        dress(A, many)
        k.box(dark, (33.3, 0.55, 0.2), (16.6, y(FOOT + 0.3), 0.05), A)
        k.box(trim, (33.2, 0.3, 0.5), (16.6, y(rim - 0.1), -0.15), A)
        battlement(A, 10.1, 23.1, rim - 0.35, 0.34)
        for s in (6.7, 26.5):
            k.box(stone, (1.5, 2.6, 0.9), (s, y(rim), -0.5), A)
            k.box(trim, (1.75, 0.3, 1.15), (s, y(rim + 2.0), -0.5), A)
        ivied.append((A, 33.2, lambda s: rim, many, 0.36, 53 + side, 0.0))
        # Its side to the house: whole toward the river's end on the north, broken down in steps on the south.
        N = Frame((-20.1 if side > 0 else 13.1, 0, z0), (side, 0), (0, -side))
        fall = (lambda s: rim if s < 8 or s > 24 else 8.6 + noise(s / 1.4, 2, 61) * 3) if whole else (lambda s: 10.9 - 0.55 * math.floor(s / 1.1) + noise(s / 0.6, 2, 67) if s < 7.5 else 6.6 + noise(s / 1.3, 2, 71) * 5.0)  # noqa: E731
        holes = [[s, 0.6, *ROWS] for s in ((3.3, 9.9, 23.4, 30.0) if whole else (23.4, 30.0))]
        pierced(k, N, 33.2, fall, holes, (stone if whole else sides, brick, sides), step=0.8)
        ivied.append((N, 33.2, fall, holes, 0.6, 83 + side, 0.0))
        for x, seed in ((4.0, 91), (-8.0, 97)):
            W = Frame((x, 0, min(z0, z1) + 0.6), (0, 1), (1, 0))
            pierced(k, W, 9.8, ragged(seed + side, 11.0, 5.0), [[4.9, 0.6, (0.0, 2.3, 2.3), (3.7, 5.9, 5.9), (7.1, 9.0, 9.0)]], (brick, brick, brick), 0.4, step=0.7)
    # A low wall of blocks across the gap on the south, as it's been left.
    k.box(sides, (0.4, 4.0, 2.0), (12.0, y(FOOT), -12.9), None)

    for args in ivied:
        F_, long_, top, holes, much, seed, d = args
        ivy(F_, long_, top, holes, much, seed, d)
    # Young trees rooted in the tops of the walls.
    for x, z, v in ((6.4, 9.8, TOP + 0.5), (6.4, 3.2, TOP + 1.0), (-6.4, -6.0, 9.2), (12.6, -14.6, 11.6), (-6.5, 9.5, 9.0), (2.0, 24.6, rim), (-12.0, -24.6, rim)):
        tall = rnd.uniform(1.6, 2.6)
        k.pipe(bark, [(x, y(v - 0.6), z), (x + 0.1, y(v + tall * 0.6), z + 0.1), (x + 0.25, y(v + tall), z)], 0.05, 5)
        for _ in range(26):
            a, h, r = rnd.uniform(0, math.tau), rnd.uniform(0.35, 1.1), rnd.uniform(0.1, 0.75)
            p = (x + math.cos(a) * r, y(v + tall * h), z + math.sin(a) * r)
            q = rnd.uniform(0.2, 0.34)
            k.poly(leaves[rnd.randrange(3)], (p[0] - q, p[1], p[2]), (p[0], p[1] - q * 0.4, p[2] + q), (p[0] + q, p[1] + q * 0.3, p[2]), (p[0], p[1] + q, p[2] - q * 0.5))
    # The iron fence along the lawn before it.
    for (ax, az), (bx, bz) in (((13.6, 27.6), (21.6, 27.6)), ((21.6, 27.6), (21.6, -27.6)), ((21.6, -27.6), (13.6, -27.6))):
        run = math.dist((ax, az), (bx, bz))
        u = ((bx - ax) / run, (bz - az) / run)
        G = Frame((ax, 0, az), u, (-u[1], u[0]))
        for i in range(int(run / 0.21) + 1):
            s = i * 0.21
            post = i % 12 == 0
            w = 0.075 if post else 0.022
            v = [G(s + a * w / 2, y(h), c * w / 2) for h in (-0.4, 2.0 if post else 1.85) for a, c in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
            k.add(iron, v, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)])
        for v in (0.18, 1.55, 1.72):
            k.box(iron, (run, 0.04, 0.035), (run / 2, y(v), 0), G)
    return k.node("smallpox-hospital", 5.0, 0.5, 12, broad=True)

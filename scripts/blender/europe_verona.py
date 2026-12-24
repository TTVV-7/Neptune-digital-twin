"""Verona for City Drive, as europe.py: the Arena, Castelvecchio with its bridge, the Lamberti tower, the Portoni della Bra and Ponte Pietra.
  python europe_verona.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import wall  # noqa: E402
from europe_halls import clockface  # noqa: E402
from europe_neva import onto, spread  # noqa: E402
from europe_towers import edges, inward  # noqa: E402
from europe_west import bowed  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import ledge, slated, upright  # noqa: E402
from mason import TAU, Kit, mix  # noqa: E402
from paris import facing  # noqa: E402


def voussoirs(k, one, other, F, s, half, spring, w, d, n=9, rise=1.0):
    """The stones round an arch's head, light and dark by turns."""
    P = lambda q, i, e: F(s - q * math.cos(math.pi * i / n), spring + (half * rise + q - half) * math.sin(math.pi * i / n), e)  # noqa: E731
    for i in range(n):
        m = other if i % 2 else one
        k.grid(m, [[P(half, i, d), P(half, i + 1, d)], [P(half + w, i, d), P(half + w, i + 1, d)], [P(half + w, i, 0), P(half + w, i + 1, 0)]], angle=20)


def tails(k, m, F, half, y, d=0.0, wide=1.5, gap=1.0, high=1.5, thick=0.5):
    """Swallowtail battlements: each splits in two at its top."""
    n = max(1, round(2 * half / (wide + gap)))
    w = (2 * half / n - gap) / 2
    for i in range(n):
        s = mix(-half, half, (i + 0.5) / n)
        cut = [(-w, high), (-w * 0.45, high * 0.86), (0, high * 0.58), (w * 0.45, high * 0.86), (w, high)]
        for e in (d, d - thick):
            k.grid(m, [[F(s + a, y, e) for a, _ in cut], [F(s + a, y + b, e) for a, b in cut]], angle=20)
        k.grid(m, [[F(s + a, y + b, e) for a, b in [(-w, 0)] + cut + [(w, 0)]] for e in (d, d - thick)], angle=20)


# ------------------------------------------------------------------------ the Arena
def arena():
    # x along its long axis ( south-east ), z to the south-west, where Piazza Bra is. Two storeys of 72 arches; at one end four arches of the outer ring, three storeys tall.
    k = Kit()
    rnd = random.Random(7)
    stone, pale, seat, brick = mat("av_stone", 0xC6AC90, 0.96), mat("av_pale", 0xD9C7AC, 0.95), mat("av_seat", 0xC2A28A, 0.96), mat("av_rough", 0xA97E63, 0.97)
    rose = mat("av_rose", 0xBE9078, 0.95)
    dark, red, sand = mat("av_dark", 0x33291F, 0.95), mat("av_red", 0x9C2F2A, 0.8), mat("av_sand", 0xC9AE80, 1.0)
    A, B, N = 69.5, 55.4, 72
    # The ring cut into bays of one length, a pier in the middle of the tall piece.
    turn = [(A * math.cos(TAU * i / 7200), B * math.sin(TAU * i / 7200)) for i in range(7201)]
    run = [0.0]
    for p, q in zip(turn, turn[1:]):
        run.append(run[-1] + math.dist(p, q))
    start = run[round((217.6 / 360) * 7200)]
    cuts, j = [], 0
    for i in range(N + 1):
        want = (start + run[-1] * i / N) % run[-1]
        j = min(range(7201), key=lambda n: abs(run[n] - want))
        t = TAU * j / 7200
        nx, nz = math.cos(t) / A, math.sin(t) / B
        l = math.hypot(nx, nz)
        cuts.append((t, nx / l, nz / l))
    at = lambda i, d: (A * math.cos(cuts[i % N][0]) + cuts[i % N][1] * d, B * math.sin(cuts[i % N][0]) + cuts[i % N][2] * d)  # noqa: E731

    def bay(i, d):
        a, b = at(i, d), at(i + 1, d)
        long = math.dist(a, b)
        nx, nz = (cuts[i % N][1] + cuts[(i + 1) % N][1]) / 2, (cuts[i % N][2] + cuts[(i + 1) % N][2]) / 2
        l = math.hypot(nx, nz)
        return facing((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, nx / l, nz / l), long / 2

    tops = [16.9 + rnd.choice((0, 0, 0.45, 0.8, 1.2)) for _ in range(N)]
    for i in range(N):
        F, h = bay(i, 0)
        gate = i % 9 in (0, 1, 3, 4, 6)
        k.arch(stone, F, -h, h, 0, 8.3, 0, 1.8, 4.6, 0, 1.6, 6, None, red if gate else dark)
        if gate:
            for s in (-0.9, 0, 0.9):
                upright(k, dark, F, s, 0, 5.9 if s == 0 else 5.4, 0.12, -1.55, -1.42)
        k.arch(stone, F, -h, h, 8.3, 14.6, 0, 1.75, 12.0, 9.3, 1.6, 6, None, dark)
        voussoirs(k, pale, rose, F, 0, 1.8, 4.6, 0.75, 0.1, 9)
        voussoirs(k, pale, rose, F, 0, 1.75, 12.0, 0.75, 0.1, 9)
        for y0, y1 in ((0, 7.7), (8.9, 14.9)):
            upright(k, pale, F, -h, y0, y1, 0.95, -0.1, 0.3)
        for y, t, d in ((7.6, 0.4, 0.35), (8.0, 0.45, 0.6), (8.45, 0.35, 0.3)):
            ledge(k, pale, F, -h, h, y, t, 0, d)
        # (The broken course of blocks along the top.)
        for s0, s1, y in ((-h, 0, tops[i]), (0, h, tops[(i * 7 + 3) % N])):
            k.grid(brick, [[F(s, q, d) for s in (s0, s1)] for q, d in ((14.6, 0.0), (y, -0.05), (y, -1.2), (15.0, -1.2))], angle=20)
            for s in (s0, s1):
                k.poly(brick, F(s, 14.6, 0), F(s, y, -0.05), F(s, y, -1.2), F(s, 14.6, -1.2))
    # The seats inside, down to the sand.
    ring = lambda a, b, y, n=N: [(a * math.cos(TAU * i / n), y, b * math.sin(TAU * i / n)) for i in range(n)]  # noqa: E731
    k.grid(brick, [ring(A - 1.2, B - 1.2, 15.4), ring(A - 5.4, B - 5.4, 15.4)], True, 20)
    rows, S = [], 20
    for i in range(S + 1):
        t = i / S
        a, b, y = mix(A - 5.4, 38.5, t), mix(B - 5.4, 23, t), mix(15.6, 1.8, t)
        rows.append(ring(a, b, y))
        if i < S:
            rows.append(ring(a, b, mix(15.6, 1.8, (i + 1) / S)))
    k.grid(seat, rows, True, 20)
    k.grid(pale, [ring(38.5, 23, 1.8), ring(38.0, 22.5, 1.8), ring(38.0, 22.5, 0.1)], True, 20)
    k.poly(sand, *ring(38.2, 22.7, 0.12, 36))
    # (Stairs down through the seats, a paler stripe.)
    for i in range(16):
        t = TAU * (i + 0.5) / 16
        c, s = math.cos(t), math.sin(t)
        w = 0.6
        P = lambda q, u, y: (mix(A - 5.4, 38.5, q) * c - s * u, y, mix(B - 5.4, 23, q) * s + c * u)  # noqa: E731
        k.poly(pale, P(0, -w, 15.9), P(0, w, 15.9), P(1, w, 2.1), P(1, -w, 2.1))
    # The wing: four arches of the outermost ring, three storeys, joined to the rest by its vaults.
    D = 5.2
    for i in range(-2, 2):
        F, h = bay(i % N, D)
        G, g = bay(i % N, 0)
        for y0, y1, half, spring, foot in ((0, 9.6, 2.1, 5.2, 0), (9.6, 18.6, 2.0, 13.6, 10.3), (18.6, 27.6, 1.7, 23.4, 20.2)):
            k.arch(stone, F, -h, h, y0, y1, 0, half, spring, foot, 2.0, 8, None, None, True)
            voussoirs(k, pale, rose, F, 0, half, spring, 0.85, 0.12, 9)
            upright(k, pale, F, -h, y0, y1 - 1.0, 1.1, -0.1, 0.42)
            for y, t, d in ((y1 - 1.0, 0.4, 0.45), (y1 - 0.6, 0.6, 0.85)):
                ledge(k, pale, F, -h, h, y, t, 0, d)
        if i == 1:
            upright(k, pale, F, h - 0.4, 0, 26.6, 1.1, -0.1, 0.42)
        for s0, s1 in ((-h, -h / 3), (-h / 3, h / 2), (h / 2, h)):
            y = 27.6 + rnd.uniform(0.6, 2.8)
            k.grid(brick, [[F(s, q, d) for s in (s0, s1)] for q, d in ((27.6, 0.0), (y, -0.1), (y, -1.7), (27.6, -2.0))], angle=20)
            for s in (s0, s1):
                k.poly(brick, F(s, 27.6, 0), F(s, y, -0.1), F(s, y, -1.7), F(s, 27.6, -2.0))
        for y in (8.8, 17.2):
            k.poly(brick, F(-h, y, -2), F(h, y, -2), G(g, y, -0.2), G(-g, y, -0.2))
    for i, e in ((-2, -1), (1, 1)):
        F, h = bay(i % N, D)
        G, g = bay(i % N, 0)
        k.poly(brick, F(e * h, 0, 0), F(e * h, 27.6, 0), F(e * h, 27.6, -2), F(e * h, 0, -2))
        k.poly(brick, F(e * h, 0, -2), F(e * h, 17.4, -2), G(e * g, 16.0, 0), G(e * g, 0, 0))
    return k.node("arena-verona", 7.0, 0.45, 12, broad=True)


# ------------------------------------------------------------------------ Castelvecchio's bridge
def level(reach, high, start, end):
    """The road's height along a bridge, as icon-places.js's deckLevel."""
    def at(s):
        t = min(1, max(0, (s + reach) / (2 * reach)))
        return start + (end - start) * t + (high - (start + end) / 2) * (1 - (2 * t - 1) ** 2)
    return at


def span(k, p, L, a, b, crown, z, foot=0.4, ring=1.0, n=14, up=1.1, thick=0.9, crenel=True, voussoir=True, soffit=True):
    """One arch of a bridge from a to b: its two faces at z either side of the road, the pale ring round its head, its underside, the wall along the road."""
    brick, white = p["brick"], p["white"]
    c, h = (a + b) / 2, (b - a) / 2
    rise = crown - foot
    R = (h * h + rise * rise) / (2 * rise)
    under = lambda s: foot + rise - R + math.sqrt(max(0.0, R * R - (s - c) ** 2))  # noqa: E731
    cuts = [mix(a, b, i / n) for i in range(n + 1)]
    for e in (-1, 1):
        F = facing(0, e * z, 0, e)
        q = -1 if e > 0 else 1
        k.grid(brick, [[F(q * s, mix(under(s), L(s) + up, t), 0) for s in cuts] for t in (0, 0.35, 0.7, 1)], angle=30)
        if voussoir:
            k.grid(white, [[F(q * s, under(s), d0) for s in cuts] if o == 0 else [F(q * (s + (s - c) / R * ring), under(s) + ring * math.sqrt(max(0.05, 1 - ((s - c) / R) ** 2)), d0) for s in cuts] for o, d0 in ((0, 0.12), (1, 0.12), (1, 0))], angle=30)
        k.grid(brick, [[F(q * s, L(s) + y, d) for s in cuts] for y, d in ((up, 0), (up, -thick), (-0.3, -thick))], angle=20)
        if crenel:
            m = max(1, round((b - a) / 2.7))
            for i in range(m):
                s = mix(a, b, (i + 0.5) / m)
                G = facing(s, e * z, 0, e)
                tails(k, brick, G, (b - a) / m / 2, L(s) + up - 0.06, 0, 9, 0.95, 1.75, 0.55)
    if soffit:
        for z0, z1, m in ((-z, -z + 1.2, white), (-z + 1.2, z - 1.2, brick), (z - 1.2, z, white)):
            k.grid(m, [[(s, under(s), zz) for s in cuts] for zz in (z0, z1)], angle=60)
    k.grid(p["way"], [[(s, L(s) - 0.12, e * (z - thick)) for s in cuts] for e in (-1, 1)], angle=30)


def block(k, p, ring, y0, y1, stone=None, tail=1.9, slits=(), windows=(), m="brick", roof=True):
    """A brick tower on any plan, pale stone up to `stone`, a course under its swallowtail battlements."""
    for F, half in edges(ring):
        if stone:
            wall(k, p["white"], F, -half, half, y0, stone, 0, 4)
        wall(k, p[m], F, -half, half, stone or y0, y1, 0, 4)
        if tail:
            ledge(k, p["white"] if stone else p[m], F, -half - 0.1, half + 0.1, y1 - 0.9, 0.24, 0, 0.14)
            tails(k, p[m], F, half, y1 - 0.05, 0, 1.6, 1.0, tail, 0.55)
        if 2 * half > 4:
            for y in slits:
                for s in spread(-half, half, 5.0):
                    k.poly(p["dark"], F(s - 0.22, y, 0.05), F(s + 0.22, y, 0.05), F(s + 0.22, y + 1.3, 0.05), F(s - 0.22, y + 1.3, 0.05))
            for y in windows:
                bowed(k, p["dark"], p["white"], F, 0, y, y + 2.1, 0.6, 0.2, False, 6)
    if roof:
        k.poly(p["way"], *[(x, y1 - 0.4, z) for x, z in inward(ring, 0.3)])


def paints():
    return {"brick": mat("vr_brick", 0xAC7558, 0.95), "white": mat("vr_white", 0xD8CFBE, 0.93), "way": mat("vr_way", 0x8A8074, 0.97), "dark": mat("vr_dark", 0x2A2420, 0.7), "tile": mat("vr_tile", 0xA9674A, 0.92),
            "old": mat("vr_old", 0x9C6A50, 0.96), "timber": mat("vr_timber", 0x5A4636, 0.9)}


def ponte_scaligero():
    # x runs over the Adige, away from the castle; 0 the water. A long flat arch, a tower on its pier, two smaller arches.
    k = Kit()
    p = paints()
    L = level(62, 10.0, 7.4, 6.6)
    Z = 4.3
    span(k, p, L, -61.7, -11.6, 8.5, Z, 0.2, 1.3, 22)
    span(k, p, L, 0.3, 27.2, 7.9, Z, 0.8, 1.0)
    span(k, p, L, 33.7, 55.8, 6.2, Z, 0.4, 0.9)
    for a, b, y, west, east in ((-12.0, 0.3, 14.2, -11.8, 8.2), (27.1, 33.8, 12.6, -9.9, 7.6), (55.6, 61.8, 10.4, -6.8, 8.0)):
        c = (a + b) / 2
        point = [(a, -Z + 0.9), (b, -Z + 0.9), (b, -6.3), (c, west), (a, -6.3)] if west < -7 else [(a, -Z + 0.9), (b, -Z + 0.9), (b, west), (a, west)]
        block(k, p, point, -4, y, 3.6, slits=(6.4,))
        block(k, p, [(a, Z - 0.9), (b, Z - 0.9), (b, east), (a, east)], -4, y, 3.6, slits=(6.4,))
        k.poly(p["way"], (a, L(a) - 0.12, -Z + 0.9), (b, L(b) - 0.12, -Z + 0.9), (b, L(b) - 0.12, Z - 0.9), (a, L(a) - 0.12, Z - 0.9))
        for e, s in ((-1, a), (1, b)):
            F = facing(s, 0, e, 0)
            wall(k, p["white"], F, -Z + 0.9, Z - 0.9, -4, L(s) - 0.15, -0.02, 4)
    return k.node("ponte-scaligero", 5.0, 0.45, 14, False)


# ------------------------------------------------------------------------ Castelvecchio
def hat(k, p, ring, y, rise=2.6, out=0.9):
    """A tower's low tiled roof, its eaves standing out over the look-out's openings."""
    c = (sum(x for x, _ in ring) / len(ring), sum(z for _, z in ring) / len(ring))
    eave = inward(ring, -out)
    for a, b in zip(eave, eave[1:] + eave[:1]):
        k.poly(p["tile"], (a[0], y, a[1]), (b[0], y, b[1]), (c[0], y + rise, c[1]))
    k.poly(p["timber"], *[(x, y, z) for x, z in eave])
    for F, half in edges(ring):
        n = max(1, round(half * 2 / 2.4))
        for s in spread(-half, half, 2 * half / n):
            k.poly(p["dark"], F(s - 0.62, y - 2.3, 0.05), F(s + 0.62, y - 2.3, 0.05), F(s + 0.62, y - 0.3, 0.05), F(s - 0.62, y - 0.3, 0.05))


def castelvecchio():
    # x away from the town, over the river, z to the east; 0 the great court. A court with a wall and towers round it, the gate to the bridge under the keep, the palace to the west.
    k = Kit()
    p = paints()
    brick, old, white, dark, tile = p["brick"], p["old"], p["white"], p["dark"], p["tile"]
    plaster = mat("cv_plaster", 0xCDB692, 0.94)
    low = -9
    def roofs(*slopes):
        for pts in slopes:
            k.poly(tile, *pts)
    def side(a, b, y0, y1, m, out):
        """A wall from a to b seen from the side of `out`, ( x, z )."""
        long = math.dist(a, b)
        nx, nz = (b[1] - a[1]) / long, (a[0] - b[0]) / long
        c = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        if nx * (out[0] - c[0]) + nz * (out[1] - c[1]) < 0:
            nx, nz = -nx, -nz
        F = facing(c[0], c[1], nx, nz)
        wall(k, m, F, -long / 2, long / 2, y0, y1, 0, 4)
        return F, long / 2

    # The museum: a long range by the river, another across the court's far end, one roof bent round the corner.
    E, C = 10.6, 13.8
    outer = [(12.9, -31.2), (28.9, 19.1), (34.4, 30.4), (39.5, 40.7), (33.8, 43.2), (1.0, 59.6)]
    for a, b in zip(outer, outer[1:]):
        F, h = side(a, b, low, E, brick if a[1] < 41 else old, ((a[0] + b[0]) / 2 + 30, (a[1] + b[1]) / 2 + (30 if a[1] > 41 else 0)))
        ledge(k, white, F, -h, h, E - 0.4, 0.4, 0, 0.45)
        ledge(k, white, F, -h, h, -0.6, 0.3, 0, 0.2)
        if h > 5:
            for s in spread(-h + 1.5, h - 1.5, 3.1):
                k.poly(dark, F(s - 0.34, E - 1.7, 0.05), F(s + 0.34, E - 1.7, 0.05), F(s + 0.34, E - 0.8, 0.05), F(s - 0.34, E - 0.8, 0.05))
            for s in spread(-h + 2, h - 2, 9.0):
                bowed(k, dark, white, F, s, 3.4, 5.6, 0.62, 0.22, False, 6)
    # (The court's side, plastered, with its pointed marble windows in twos and an open arcade.)
    for a, b, inside in (((2.7, -22.2), (22.6, 36.1), (-20, 10)), ((22.6, 36.1), (-7.3, 46.3), (0, 0))):
        F, h = side(a, b, -0.6, E, plaster, inside)
        ledge(k, white, F, -h, h, E - 0.4, 0.4, 0, 0.5)
        for s in spread(-h + 1, h - 1, 6.0):
            for q in (-0.72, 0.72):
                for y0, y1 in ((6.2, 9.2),):
                    k.poly(dark, F(s + q - 0.55, y0, 0.06), F(s + q + 0.55, y0, 0.06), F(s + q + 0.55, y1 - 0.8, 0.06), F(s + q + 0.3, y1 - 0.25, 0.06), F(s + q, y1, 0.06), F(s + q - 0.3, y1 - 0.25, 0.06), F(s + q - 0.55, y1 - 0.8, 0.06))
            for e in (-1.45, 0, 1.45):
                upright(k, white, F, s + e, 6.1, 9.0, 0.26, 0, 0.18)
            k.box(white, (3.4, 0.24, 0.4), (s, 5.9, 0.16), F)
            k.grid(white, [[F(s - 1.55, 9.0, 0.14), F(s, 9.9, 0.14), F(s + 1.55, 9.0, 0.14)], [F(s - 1.55, 9.25, 0.14), F(s, 10.15, 0.14), F(s + 1.55, 9.25, 0.14)]], angle=20)
            k.poly(dark, F(s - 1.5, 0, 0.06), F(s + 1.5, 0, 0.06), *[F(s + 1.5 * math.cos(math.pi * i / 8), 2.6 + 1.5 * math.sin(math.pi * i / 8), 0.06) for i in range(9)])
            voussoirs(k, white, brick, F, s, 1.5, 2.6, 0.45, 0.14, 9)
    side((2.7, -22.2), (12.9, -31.2), low, E, old, (0, -60))
    side((-7.3, 46.3), (1.0, 59.6), -1, E, old, (-40, 60))
    R0, R1, RC, RS = (8.4, -26.6), (25.6, 28.0), (28.2, 39.6), (-3.4, 53.0)
    up = lambda q, y: (q[0], y, q[1])  # noqa: E731
    roofs([(1.9, E, -22.0), (22.0, E, 35.6), up(RC, C), up(R1, C), up(R0, C)], [(13.8, E, -31.4), (29.8, E, 18.9), (40.3, E, 40.5), up(RC, C), up(R1, C), up(R0, C)],
          [(22.0, E, 35.6), (-7.9, E, 45.8), up(RS, C), up(RC, C)], [(34.2, E, 43.8), (1.2, E, 60.3), up(RS, C), up(RC, C)])
    k.poly(old, (2.7, E, -22.2), (12.9, E, -31.2), up(R0, C))
    k.poly(old, (-7.3, E, 46.3), (1.0, E, 59.6), up(RS, C))

    # The town's wall: swallowtails along it, a walk behind them; its three towers, and the one on the river.
    for a, b in (((-41.5, -4.6), (-22.4, 27.9)), ((-24.6, 34.0), (-9.6, 57.0))):
        F, h = side(a, b, -4, 9.6, brick, (-60, 60))
        ledge(k, white, F, -h, h, -0.2, 0.3, 0, 0.16)
        tails(k, brick, F, h, 9.55, 0, 1.5, 1.1, 1.8, 0.6)
        wall(k, old, F, -h, h, -0.5, 8.2, -3.6, 4)
        k.poly(p["way"], F(-h, 8.2, -0.6), F(h, 8.2, -0.6), F(h, 8.2, -3.6), F(-h, 8.2, -3.6))
        wall(k, old, F, -h, h, 8.2, 9.6, -0.6, 6)
    towers = (([(-53.8, -7.5), (-46.9, -13.6), (-41.5, -4.6), (-48.2, 0.1)], 18.0), ([(-25.9, 30.1), (-18.8, 25.7), (-14.2, 34.2), (-21.3, 38.2)], 17.4),
              ([(-10.9, 56.8), (-1.7, 51.8), (1.6, 61.7), (-6.7, 64.8)], 17.0), ([(33.8, 43.1), (42.4, 39.7), (45.5, 47.6), (36.7, 50.9)], 19.6))
    for i, (ring, y) in enumerate(towers):
        block(k, p, ring, low if i == 3 else -4, y, None, 0, slits=(4.0, 9.0), windows=(12.0,), roof=False)
        hat(k, p, ring, y)
    # (A clock on the first; the gate and its little bridge under the second.)
    F, h = list(edges(towers[0][0]))[0]
    for F, h in edges(towers[0][0]):
        if F(0, 0, 1)[2] - F(0, 0, 0)[2] > 0.5:
            clockface(k, white, brick, dark, F, 11.0, 1.3, 0.12)
    for F, h in edges(towers[1][0]):
        dx = F(0, 0, 1)[0] - F(0, 0, 0)[0]
        if dx < -0.6 or dx > 0.6:
            k.poly(dark, F(-1.6, 0, 0.1), F(1.6, 0, 0.1), *[F(1.6 * math.cos(math.pi * i / 8), 3.0 + 1.6 * math.sin(math.pi * i / 8), 0.1) for i in range(9)])
            voussoirs(k, white, brick, F, 0, 1.6, 3.0, 0.5, 0.2, 9)

    # The keep over the way to the bridge, the arch that way goes through, the wall on to the river range.
    block(k, p, [(5.9, -46.9), (14.6, -47.1), (14.9, -38.8), (6.2, -38.6)], low, 30.6, None, 2.2, slits=(4, 9.6, 21.0), windows=(15.4, 25.6))
    for e, x in ((1, 15.0), (-1, 6.4)):
        F = facing(x, -35.25, e, 0)
        k.arch(brick, F, -3.5, 3.5, -0.6, 9.4, 0, 2.6, 3.0, -0.6, 4.3, 10, None, None, False, old)
        voussoirs(k, white, brick, F, 0, 2.6, 3.0, 0.6, 0.12, 11)
        tails(k, brick, F, 3.5, 9.35, 0, 1.5, 0.9, 1.8, 0.6)
    k.poly(p["way"], (6.4, 9.0, -38.7), (15, 9.0, -38.7), (15, 9.0, -31.7), (6.4, 9.0, -31.7))
    side((15.0, -38.7), (15.0, -31.0), low, -0.6, white, (60, -35))
    side((12.9, -31.2), (15.0, -31.7), low, 9.4, brick, (40, -20))
    side((5.1, -24.9), (6.4, -31.7), -0.6, 9.4, brick, (-20, -30))

    # The palace: two ranges side by side, one along the river, the outer gate with the way through it.
    block(k, p, [(-43.4, -40.6), (-54.0, -34.5), (-57.2, -41.5), (-47.1, -46.4), (-47.6, -48.5), (-12.7, -57.8), (-10.6, -49.5)], -3, 9.4, None, 1.8, slits=(2.4, 6.0))
    ring = [(-49.5, -29.8), (-51.1, -34.6), (-42.2, -39.2), (-22.8, -44.9), (-21.5, -32.1), (-47.2, -23.7)]
    block(k, p, ring, -1, 10.6, None, 0, slits=(2.0,), windows=(6.0,), roof=False)
    eave = inward(ring, -0.6)
    a, b = (-42.5, 13.6, -32.0), (-27.0, 13.6, -37.6)
    roofs([up(eave[0], 10.6), up(eave[1], 10.6), up(eave[2], 10.6), a], [up(eave[2], 10.6), up(eave[3], 10.6), b, a], [up(eave[3], 10.6), up(eave[4], 10.6), b], [up(eave[4], 10.6), up(eave[5], 10.6), a, b], [up(eave[5], 10.6), up(eave[0], 10.6), a])
    ring = [(6.6, -100.9), (6.4, -93.3), (5.9, -67.3), (9.2, -53.5), (4.9, -52.2), (-5.3, -52.0), (-12.4, -77.9), (-1.3, -83.6), (-0.3, -93.5), (0, -101.5)]
    block(k, p, ring, low, 10.4, None, 0, slits=(3.4,), windows=(6.4,), roof=False)
    T = 13.2
    q = [(3.2, -100.6), (3.1, -84.0), (-2.6, -76.0), (0.6, -56.0)]
    roofs([(7.2, 10.4, -101), (6.6, 10.4, -67.3), up(q[2], T), up(q[1], T), up(q[0], T)], [(6.6, 10.4, -67.3), (9.8, 10.4, -53.0), up(q[3], T), up(q[2], T)], [(9.8, 10.4, -53.0), (4.9, 10.4, -51.6), (-5.6, 10.4, -51.4), up(q[3], T)],
          [(-5.6, 10.4, -51.4), (-13.0, 10.4, -78.0), up(q[2], T), up(q[3], T)], [(-13.0, 10.4, -78.0), (-1.6, 10.4, -84.0), up(q[1], T), up(q[2], T)], [(-1.6, 10.4, -84.0), (-0.6, 10.4, -101.5), up(q[0], T), up(q[1], T)], [(-0.6, 10.4, -101.6), (7.2, 10.4, -101), up(q[0], T)])
    side((5.9, -46.9), (9.2, -53.5), low, 8.4, brick, (40, -50))
    block(k, p, [(-55.0, -20.9), (-57.0, -26.3), (-49.5, -29.8), (-46.9, -23.2)], -2, 10.6, None, 1.8, slits=(4.0,))
    long = math.dist((-55.0, -20.9), (-51.4, -9.4))
    F = facing(-53.2, -15.15, -11.5 / long, 3.6 / long)
    G = facing(-53.2 + 11.5 / long * 5.6, -15.15 - 3.6 / long * 5.6, 11.5 / long, -3.6 / long)
    for H in (F, G):
        k.arch(brick, H, -long / 2, long / 2, -0.8, 9.0, 0, 2.8, 3.2, -0.8, 2.8, 10, None, None, False, old)
        voussoirs(k, white, brick, H, 0, 2.8, 3.2, 0.6, 0.12, 11)
        tails(k, brick, H, long / 2, 8.95, 0, 1.5, 1.0, 1.8, 0.6)
    k.poly(p["way"], F(-long / 2, 8.6, 0), F(long / 2, 8.6, 0), G(-long / 2, 8.6, 0), G(long / 2, 8.6, 0))
    return k.node("castelvecchio", 5.0, 0.45, 14, False)


# ------------------------------------------------------------------------ the Lamberti tower
def torre_lamberti():
    # x faces Piazza delle Erbe. Stripes of brick and tufa, then brick; a great clock; bells behind three-light windows; an eight-sided white crown.
    k = Kit()
    brick, tufa, white, dark = mat("tl_brick", 0x94573C, 0.95), mat("tl_tufa", 0xC4AE88, 0.95), mat("tl_white", 0xDCD6CA, 0.9), mat("tl_dark", 0x2A2522, 0.7)
    face, iron = mat("tl_face", 0xEDE8DC, 0.8), mat("tl_iron", 0x3A3A3C, 0.6, 0.4)
    H = 4.45
    for i, (name, F, half) in enumerate(onto(-H, H, -H, H)):
        # The striped foot: 34 courses of each.
        n, y1 = 46, 36.8
        for j in range(n):
            y = y1 * j / n
            wall(k, brick if j % 2 else tufa, F, -half, half, y, y1 * (j + 1) / n, 0, 4.5)
        wall(k, brick, F, -half, half, y1, 64.0, 0, 3)
        for s, y in ((0, 41.0), (1.8, 46.4), (-1.6, 24.0), (1.6, 13.0)):
            if name == "x" and y == 46.4:
                continue
            bowed(k, dark, white, F, s, y, y + 2.2, 0.55, 0.26, False, 6)
        # The bells: three lights under one striped arch, a balcony on brackets before it.
        k.poly(dark, F(-1.9, 55.6, 0.05), F(1.9, 55.6, 0.05), *[F(1.9 * math.cos(math.pi * q / 10), 59.6 + 1.9 * math.sin(math.pi * q / 10), 0.05) for q in range(11)])
        voussoirs(k, white, brick, F, 0, 1.9, 59.6, 0.8, 0.22, 13)
        for s in (-1.9, -0.65, 0.65, 1.9):
            k.column(white, F, s, 0.16, 55.6, 59.0, 0.17, 6)
        for s in (-1.27, 0, 1.27):
            k.pipe(white, [F(s - 0.6 * math.cos(math.pi * q / 5), 59.0 + 0.62 * math.sin(math.pi * q / 5), 0.16) for q in range(6)], 0.13, 4, caps=False)
        ledge(k, white, F, -2.9, 2.9, 54.7, 0.35, 0, 1.1)
        for s in spread(-2.9, 2.9, 0.42):
            upright(k, white, F, s, 55.05, 55.95, 0.14, 0.86, 1.0)
        ledge(k, white, F, -2.9, 2.9, 55.95, 0.18, 0.78, 1.1)
        for s in (-2.4, -0.8, 0.8, 2.4):
            k.grid(white, [[F(s + a, y, d) for a in (-0.2, 0.2)] for y, d in ((53.4, 0), (53.9, 0.5), (54.7, 1.0))], angle=40)
        # The gallery standing out on brackets, its railing.
        for s in spread(-half - 0.6, half + 0.6, 0.95):
            k.grid(white, [[F(s + a, y, d) for a in (-0.18, 0.18)] for y, d in ((62.6, 0), (63.2, 0.5), (64.0, 1.2))], angle=40)
            for a in (-0.18, 0.18):
                k.poly(white, F(s + a, 62.6, 0), F(s + a, 63.2, 0.5), F(s + a, 64.0, 1.2), F(s + a, 64.0, 0))
        ledge(k, white, F, -half - 1.4, half + 1.4, 64.0, 0.45, -1, 1.45)
        k.pipe(iron, [F(-half - 1.3, 65.5, 1.3), F(half + 1.3, 65.5, 1.3)], 0.05, 4)
        for s in spread(-half - 1.3, half + 1.3, 0.8):
            upright(k, iron, F, s, 64.4, 65.5, 0.05, 1.28, 1.32)
        # Its square neck, a white panel under a bow on each side.
        G = facing(0, 0, *((1, 0), (0, 1), (-1, 0), (0, -1))[i])
        wall(k, brick, G, -3.5, 3.5, 64.4, 68.6, 3.5, 3)
        k.poly(white, G(-1.6, 64.6, 3.58), G(1.6, 64.6, 3.58), *[G(1.6 * math.cos(math.pi * q / 8), 66.6 + 1.6 * math.sin(math.pi * q / 8), 3.58) for q in range(9)])
        k.poly(dark, G(-0.55, 64.6, 3.62), G(0.55, 64.6, 3.62), G(0.55, 66.8, 3.62), G(-0.55, 66.8, 3.62))
        ledge(k, white, G, -3.7, 3.7, 68.4, 0.4, 0, 3.8)
    # The clock: a white round on the piazza's side.
    F = facing(H, 0, 1, 0)
    clockface(k, face, white, dark, F, 46.8, 2.5, 0.2)
    for i in range(12):
        a = TAU * i / 12
        k.poly(dark, *[F(r * math.sin(a + w), 46.8 + r * math.cos(a + w), 0.26) for r, w in ((2.0, -0.05), (2.35, -0.05), (2.35, 0.05), (2.0, 0.05))])
    ledge(k, white, F, -3.0, 3.0, 50.4, 0.35, 0, 0.9)
    # The crown: eight sides, two narrow lights in each, a shaft on every corner, its own cornice and parapet.
    R, T = 3.95, TAU / 16
    at = lambda prof, m_, a=20: k.turned(m_, prof, 8, (0, 0, 0), turn=T, angle=a)  # noqa: E731
    at([(R + 0.3, 68.6), (R + 0.3, 69.3), (R, 69.4), (R, 71.0), (R + 0.15, 71.1), (R + 0.15, 71.4), (R, 71.5), (R, 77.6)], white)
    at([(R, 77.6), (R + 0.35, 77.9), (R + 0.35, 78.4), (R + 1.2, 79.2), (R + 1.3, 79.9), (R + 1.1, 80.0), (R + 0.95, 80.0), (R + 0.95, 81.0), (R + 0.7, 81.0), (R + 0.7, 80.1)], white)
    at([(R + 0.8, 80.2), (2.2, 81.4), (0.1, 82.2)], tufa)
    ap = R * math.cos(TAU / 16)
    for i in range(8):
        a = TAU * i / 8
        F = facing(ap * math.cos(a), ap * math.sin(a), math.cos(a), math.sin(a))
        for s in (-0.62, 0.62):
            k.poly(dark, F(s - 0.42, 71.7, 0.05), F(s + 0.42, 71.7, 0.05), F(s + 0.42, 75.4, 0.05), F(s + 0.24, 75.9, 0.05), F(s, 76.1, 0.05), F(s - 0.24, 75.9, 0.05), F(s - 0.42, 75.4, 0.05))
        k.column(white, F, 0, 0.12, 71.5, 75.4, 0.13, 6)
        c = a + TAU / 16
        k.column(white, facing(0, 0, 1, 0), -(R + 0.05) * -math.sin(c), (R + 0.05) * math.cos(c), 71.5, 77.6, 0.28, 6)
        for s in (-1.0, 0, 1.0):
            k.grid(white, [[F(s + u, y, d) for u in (-0.16, 0.16)] for y, d in ((77.9, 0.3), (78.4, 0.5), (79.3, 1.1))], angle=40)
    k.pipe(iron, [(0, 82, 0), (0, 85.5, 0)], 0.07, 4)
    return k.node("torre-lamberti", 5.0, 0.42, 16)


# ------------------------------------------------------------------------ the Portoni della Bra
def portoni_bra():
    # x faces Piazza Bra. Two tall arches of pale stone in a brick wall with swallowtails, a clock between them; the five-sided tower beside it.
    k = Kit()
    p = paints()
    brick, white, dark = p["brick"], mat("pb_white", 0xDCCDB8, 0.92), p["dark"]
    rose, face = mat("pb_rose", 0xCBB09A, 0.92), mat("pb_face", 0x4A4038, 0.7)
    half, spring, T = 4.75, 7.6, 1.6
    for e in (1, -1):
        F = facing(e * T, 0, e, 0)
        q = e
        for c in (-1, 1):
            m = c * (half + 1.6)
            s0, s1 = (0, m + half + 1.3) if c > 0 else (m - half - 1.3, 0)
            k.arch(white, F, s0, s1, 0, spring + half + 1.1, m, half, spring, 0, T, 14, None, None, False, white)
            voussoirs(k, white, rose, F, m, half, spring, 1.05, 0.14, 15)
        W = 2 * half + 2.9
        wall(k, brick, F, -W, W, spring + half + 1.1, 16.2, 0.05, 3)
        # (Beside the arches, brick again.)
        for a, b in ((-15.0, -W), (W, 15.0)):
            wall(k, brick, F, a, b, 0, 16.2, 0.02, 4)
        for y in range(9):
            for s in (-W + 0.4, 0, W - 0.4):
                if y % 2:
                    k.poly(rose, *[F(s + a, 0.1 + y * 0.84 + b, 0.03) for a, b in ((-1.2 if not s else -0.8, 0), (1.2 if not s else 0.8, 0), (1.2 if not s else 0.8, 0.8), (-1.2 if not s else -0.8, 0.8))])
        ledge(k, white, F, -W, W, spring - 0.3, 0.32, 0, 0.16)
        ledge(k, brick, F, -15.0, 15.0, 15.6, 0.35, 0.05, 0.35)
        clockface(k, face, white, white, F, 12.9, 1.45, 0.2)
        for i in range(12):
            a = TAU * i / 12
            k.poly(white, *[F(r * math.sin(a + w), 12.9 + r * math.cos(a + w), 0.26) for r, w in ((1.1, -0.06), (1.38, -0.06), (1.38, 0.06), (1.1, 0.06))])
    F = facing(T + 0.05, 0, 1, 0)
    tails(k, brick, F, 15.0, 16.15, 0, 2.0, 1.3, 2.4, 0.9)
    k.poly(p["way"], (-T, 16.2, -15), (T, 16.2, -15), (T, 16.2, 15), (-T, 16.2, 15))
    a = math.radians(20.2)
    own = lambda n, e: ((n + 0.1) * math.cos(a) + (e - 0.65) * math.sin(a), (e - 0.65) * math.cos(a) - (n + 0.1) * math.sin(a))  # noqa: E731
    ring = [own(n, e) for n, e in ((-10.8, 21.3), (-15.4, 19.2), (-17.9, 14.2), (-12.5, 12.1), (-6.2, 14.6), (-9.6, 22.2))]
    block(k, p, ring, 0, 26.6, None, 2.4, slits=(6, 14, 20), windows=(23.0,))
    return k.node("portoni-bra", 5.0, 0.45, 16)


# ------------------------------------------------------------------------ Ponte Pietra
def ponte_pietra():
    # x north-east over the river from the old town, 0 the water. Five arches, three of brick and two the Romans' own white stone; a round eye in its middle, a tower over its town end.
    k = Kit()
    p = paints()
    roman = dict(p, brick=mat("pp_roman", 0xCFC5B1, 0.95))
    brick, white, dark = p["brick"], p["white"], p["dark"]
    L, Z = level(47.5, 9.4, 6.8, 6.8), 3.7
    arches = ((-44.4, -30.6, 5.7, p), (-28.0, -12.0, 7.0, p), (-7.8, 10.0, 7.7, p), (13.6, 28.6, 6.8, roman), (31.8, 44.6, 5.5, roman))
    for a, b, y, q in arches:
        span(k, q, L, a, b, y, Z, 0.6, 1.0, 12, 1.0, 0.5, False)
    solid = ((-47.6, -44.4, brick), (-30.6, -28.0, brick), (-12.0, -7.8, brick), (10.0, 13.6, roman["brick"]), (28.6, 31.8, roman["brick"]), (44.6, 47.6, roman["brick"]))
    for j, (a, b, m) in enumerate(solid):
        c, h = (a + b) / 2, (b - a) / 2
        for e in (-1, 1):
            F = facing(c, e * Z, 0, e)
            wall(k, white, F, -h, h, -4, 2.4, 0, 4)
            wall(k, m, F, -h, h, 2.4, L(c) + 1.0, 0, 3)
            k.grid(m, [[F(s, y, d) for s in (-h, h)] for y, d in ((L(c) + 1.0, 0), (L(c) + 1.0, -0.5), (L(c) - 0.3, -0.5))], angle=20)
            if 0 < j < 5:
                # (Its cutwater, a point upstream and down.)
                w, t = h + 0.7, 3.4 if e < 0 else 2.6
                k.grid(white, [[(c - w, y, e * Z), (c, y, e * (Z + t)), (c + w, y, e * Z)] for y in (-4, 0, 3.0)], angle=20)
                k.poly(white, (c - w, 3.0, e * Z), (c, 3.0, e * (Z + t)), (c + w, 3.0, e * Z), (c, 4.6, e * Z))
            if j == 2:
                ring = lambda q, d: [F(1.15 * q * math.cos(TAU * i / 16), 5.9 + 1.35 * q * math.sin(TAU * i / 16), d) for i in range(16)]  # noqa: E731,B023
                k.poly(dark, *ring(1.0, 0.05))
                for i in range(16):
                    P = lambda q, u, d: F(1.15 * q * math.cos(TAU * u / 16), 5.9 + 1.35 * q * math.sin(TAU * u / 16), d)  # noqa: E731,B023
                    k.grid(white if i % 2 else brick, [[P(1.0, i, 0.12), P(1.0, i + 1, 0.12)], [P(1.4, i, 0.12), P(1.4, i + 1, 0.12)]], angle=20)
        for x, e in ((a, -1), (b, 1)):
            wall(k, white, facing(x, 0, e, 0), -Z, Z, -4, 0.8, 0, 4)
        k.poly(p["way"], (a, L(a) - 0.12, -Z + 0.4), (b, L(b) - 0.12, -Z + 0.4), (b, L(b) - 0.12, Z - 0.4), (a, L(a) - 0.12, Z - 0.4))
    n = 24
    for e in (-1, 1):
        F = facing(0, e * Z, 0, e)
        cuts = [mix(-47.6, 47.6, i / n) for i in range(n + 1)]
        k.grid(white, [[F(-e * s, L(s) + 1.0 + y, d) for s in cuts] for y, d in ((-0.02, 0.12), (0.18, 0.12), (0.18, -0.62), (-0.02, -0.62))], angle=20)
    # The tower: the way goes through its foot; brick over stone, a look-out under its tiles.
    ring = [(-56.0, -4.3), (-48.0, -4.3), (-48.0, 4.3), (-56.0, 4.3)]
    for name, F, half in onto(-56.0, -48.0, -4.3, 4.3):
        if name in ("x", "-x") or abs(F(0, 0, 1)[0] - F(0, 0, 0)[0]) > 0.5:
            k.arch(brick, F, -half, half, 0, 15.2, 0, 2.0, 10.2, 6.4, 4.0, 10, None, None, False, p["old"])
            voussoirs(k, white, brick, F, 0, 2.0, 10.2, 0.6, 0.12, 11)
            wall(k, brick, F, -half, half, 15.2, 28.4, 0, 3)
        else:
            wall(k, brick, F, -half, half, 0, 28.4, 0, 4)
        for y in (17.0, 21.6):
            bowed(k, dark, white, F, 0, y, y + 2.2, 0.6, 0.22, False, 6)
        ledge(k, white, F, -half - 0.1, half + 0.1, 25.4, 0.3, 0, 0.2)
        for s in (-half + 0.35, half - 0.35):
            for j in range(9):
                k.poly(white, *[F(s + u, 1.2 + j * 1.5 + v, 0.04) for u, v in ((-0.35, 0), (0.35, 0), (0.35, 0.8), (-0.35, 0.8))])
    hat(k, p, ring, 28.4, 2.4, 1.0)
    return k.node("ponte-pietra", 5.0, 0.45, 14, False)


BUILD = {"arena-verona": arena, "ponte-scaligero": ponte_scaligero, "castelvecchio": castelvecchio, "torre-lamberti": torre_lamberti, "portoni-bra": portoni_bra, "ponte-pietra": ponte_pietra}

if __name__ == "__main__":
    import lib
    out, names = sys.argv[1], sys.argv[2:] or list(BUILD)
    for name in names:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])

"""Bologna for City Drive, as europe.py: the two leaning towers, San Petronio, the town hall with the notaries' palace, King Enzo's palace with Neptune's fountain, San Luca on its hill.
  python europe_bologna.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import cube, wall  # noqa: E402
from europe_halls import clockface  # noqa: E402
from europe_neva import onto, spread  # noqa: E402
from europe_towers import edges, inward  # noqa: E402
from europe_verona import block, tails, voussoirs  # noqa: E402
from europe_west import bowed  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import ledge, slated, upright  # noqa: E402
from mason import TAU, Kit, mix  # noqa: E402
from paris import facing, statue  # noqa: E402


def paints():
    return {"brick": mat("bo_brick", 0xA9765A, 0.95), "white": mat("bo_white", 0xD6C9B2, 0.92), "way": mat("bo_way", 0x8A7A68, 0.97), "dark": mat("bo_dark", 0x2A2420, 0.7), "tile": mat("bo_tile", 0xA8624A, 0.92),
            "old": mat("bo_old", 0x9A6A50, 0.96), "timber": mat("bo_timber", 0x5A4636, 0.9), "terra": mat("bo_terra", 0x9E5A40, 0.93)}


def pointed(F, s, y0, y1, w, d=0.05, n=4):
    """A pointed opening's outline: its feet at y0, its tip at y1, half as wide as w."""
    rise = w * 1.35
    side = [(w * math.cos(t * math.pi / 2) ** 0.8, y1 - rise + rise * math.sin(t * math.pi / 2)) for t in (i / n for i in range(n + 1))]
    return [F(s - w, y0, d), F(s + w, y0, d)] + [F(s + a, b, d) for a, b in side[:-1]] + [F(s, y1, d)] + [F(s - a, b, d) for a, b in side[-2::-1]]


def ogee(k, m, F, s, y0, y1, w, wide=0.4, d=0.16, n=4):
    """A flat moulding round such an opening."""
    a, b = pointed(F, s, y0, y1, w, d, n)[1:], pointed(F, s, y0, y1 + wide * 1.2, w + wide, d, n)[1:]
    k.grid(m, [a + [F(s - w, y0, d)], b + [F(s - w - wide, y0, d)]], angle=20)


def leaning(k, p, m, base, top, y0, y1, holes, rnd):
    """A plain tower that leans: its plan at y0 and at y1, small holes left where the builders' beams went."""
    P = lambda i, t, u: tuple(mix(mix(base[i % 4][a], base[(i + 1) % 4][a], u), mix(top[i % 4][a], top[(i + 1) % 4][a], u), t) for a in (0, 1))  # noqa: E731
    n, r = 2, max(2, round((y1 - y0) / 5))
    for i in range(4):
        k.grid(m, [[(P(i, j / r, u / n)[0], mix(y0, y1, j / r), P(i, j / r, u / n)[1]) for u in range(n + 1)] for j in range(r + 1)], angle=20)
        a, b = base[i], base[(i + 1) % 4]
        l = math.dist(a, b)
        nx, nz = (b[1] - a[1]) / l, (a[0] - b[0]) / l
        cx, cz = sum(q[0] for q in base) / 4, sum(q[1] for q in base) / 4
        if nx * (a[0] - cx) + nz * (a[1] - cz) < 0:
            nx, nz = -nx, -nz
        for _ in range(holes):
            t, u = rnd.uniform(0.06, 0.96), rnd.uniform(0.12, 0.88)
            t = round(t * r * 1.6) / r / 1.6
            x, z = P(i, t, u)
            y, w = mix(y0, y1, t), 0.17
            ux, uz = (b[0] - a[0]) / l, (b[1] - a[1]) / l
            k.poly(p["dark"], *[(x + ux * q * w + nx * 0.05, y + v * 0.2, z + uz * q * w + nz * 0.05) for q, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    return P


# ------------------------------------------------------------------------ the two towers
def due_torri():
    # 0 the foot of the Asinelli; x north, z east. It leans over the west, the shorter one beside it further over the south-east.
    k = Kit()
    p = paints()
    rnd = random.Random(4)
    brick, stone, dark = mat("bt_brick", 0xB08263, 0.96), mat("bt_stone", 0xC3B7A2, 0.95), p["dark"]
    # The walled walk round the great one's foot, over its shops.
    ring = (-7.5, 7.5, -7.7, 7.7)
    for name, F, h in onto(*ring):
        n = 4
        w = 2 * h / n
        for i in range(n):
            s = mix(-h, h, (i + 0.5) / n)
            k.arch(p["brick"], F, s - w / 2, s + w / 2, 0, 6.4, s, w / 2 - 0.55, 3.2, 0, 1.0, 8, None, dark)
            voussoirs(k, p["white"], p["brick"], F, s, w / 2 - 0.55, 3.2, 0.35, 0.1, 9)
        wall(k, p["brick"], F, -h, h, 6.4, 9.2, 0, 3)
        ledge(k, p["white"], F, -h, h, 6.3, 0.25, 0, 0.18)
        # (The walk stands out on little arches.)
        for s in spread(-h, h, 1.25):
            k.grid(p["terra"], [[F(s + a, y, d) for a in (-0.16, 0.16)] for y, d in ((7.3, 0.0), (8.2, 0.5), (9.2, 0.9))], angle=30)
            k.poly(dark, *[F(s + 0.625 + 0.42 * math.cos(math.pi * i / 4), 8.2 + 0.5 * math.sin(math.pi * i / 4), 0.06) for i in range(5)], F(s + 0.2, 7.5, 0.06), F(s + 1.05, 7.5, 0.06))
        G = lambda s, y, d=0.0, F=F: F(s, y, d + 0.9)  # noqa: E731
        k.poly(p["terra"], F(-h - 0.9, 9.2, 0), F(h + 0.9, 9.2, 0), F(h + 0.9, 9.2, 0.9), F(-h - 0.9, 9.2, 0.9))
        wall(k, p["brick"], G, -h - 0.9, h + 0.9, 9.2, 10.6, 0, 3)
        tails(k, p["brick"], G, h + 0.9, 10.55, 0, 1.2, 0.9, 1.5, 0.45)
    k.poly(p["way"], (-8.2, 9.6, -8.4), (8.2, 9.6, -8.4), (8.2, 9.6, 8.4), (-8.2, 9.6, 8.4))
    sq = lambda x, z, h, a=0.0: [(x + h * (c * math.cos(a) - s * math.sin(a)), z + h * (c * math.sin(a) + s * math.cos(a))) for c, s in ((-1, -1), (1, -1), (1, 1), (-1, 1))]  # noqa: E731
    west = (0.34 * 2.2, -0.94 * 2.2)
    y = 88.0
    on = lambda t: (west[0] * t, west[1] * t)  # noqa: E731
    leaning(k, p, brick, sq(0, 0, 4.45), sq(*on(y / 97), 3.35), 0, y, 46, rnd)
    # (Its top: a course, the look-out drawn in a little, battlements.)
    c = on(0.92)
    for name, F, h in onto(c[0] - 3.35, c[0] + 3.35, c[1] - 3.35, c[1] + 3.35):
        ledge(k, p["terra"], F, -h - 0.35, h + 0.35, y, 0.5, 0, 0.4)
        k.grid(brick, [[F(s, q, d) for s in (-h - 0.35, h + 0.35)] for q, d in ((y + 0.5, 0.35), (y + 1.7, 0.35), (y + 1.7, -0.1))], angle=20)
        for s in spread(-h - 0.3, h + 0.3, 1.4):
            k.box(brick, (0.75, 0.8, 0.4), (s, y + 1.7, 0.15), F)
        for s in (-1.6, 0, 1.6):
            k.poly(dark, *[F(s + a, q, 0.05) for a, q in ((-0.42, y - 5.2), (0.42, y - 5.2), (0.42, y - 3.6), (0.25, y - 3.2), (-0.25, y - 3.2), (-0.42, y - 3.6))])
    k.poly(p["way"], *[(x, y + 0.4, z) for x, z in sq(c[0], c[1], 3.5)])
    c = on(0.97)
    for name, F, h in onto(c[0] - 2.5, c[0] + 2.5, c[1] - 2.5, c[1] + 2.5):
        wall(k, brick, F, -h, h, y + 0.4, y + 6.4, 0, 3)
        bowed(k, dark, p["terra"], F, 0, y + 1.6, y + 4.6, 0.8, 0.22, False, 6)
        ledge(k, p["terra"], F, -h - 0.2, h + 0.2, y + 6.2, 0.4, 0, 0.25)
        for s in spread(-h, h, 1.3):
            k.box(brick, (0.7, 0.8, 0.35), (s, y + 6.6, 0.0), F)
    k.poly(p["way"], *[(x, y + 6.5, z) for x, z in sq(c[0], c[1], 2.5)])
    # (Some windows up its shaft, each side.)
    for j, q in enumerate((16, 27, 39, 52, 66)):
        x, z = on(q / 97)
        h = mix(4.45, 3.35, q / y)
        for name, F, _ in onto(x - h, x + h, z - h, z + h):
            if (j + len(name)) % 2:
                bowed(k, dark, p["terra"], F, 0.5 if j % 2 else -0.5, q, q + 1.8, 0.4, 0.16, False, 5)
    # The Garisenda, cut down to half its height when it began to go.
    a = math.radians(-19.9)
    gx, gz = 17.2, -5.2
    lean = (-1.4, 2.9)
    leaning(k, p, stone, sq(gx, gz, 3.95, a), sq(gx + lean[0] * 0.13, gz + lean[1] * 0.13, 3.9, a), 0, 6.2, 4, rnd)
    leaning(k, p, brick, sq(gx + lean[0] * 0.13, gz + lean[1] * 0.13, 3.72, a), sq(gx + lean[0], gz + lean[1], 3.6, a), 6.2, 48, 34, rnd)
    k.poly(p["way"], *[(x, 48, z) for x, z in sq(gx + lean[0], gz + lean[1], 3.6, a)])
    for F, h in edges(sq(gx + lean[0], gz + lean[1], 3.6, a)):
        ledge(k, p["terra"], F, -h, h, 47.4, 0.6, 0, 0.14)
    return k.node("due-torri", 6.0, 0.45, 14)


# ------------------------------------------------------------------------ San Petronio
def san_petronio():
    # x north, its front over the Piazza Maggiore at 62; z east. Marble to a third of its front, rough brick above that never got its own.
    k = Kit()
    p = paints()
    rnd = random.Random(9)
    brick, rough, white, pink, dark, tile = mat("sp_brick", 0xAE8560, 0.96), mat("sp_rough", 0x8E6A50, 0.98), mat("sp_white", 0xDCD5C8, 0.85), mat("sp_pink", 0xC79A86, 0.88), p["dark"], p["tile"]
    pane, door = mat("sp_pane", 0x343B40, 0.35), mat("sp_door", 0x4A3526, 0.8)
    X = 62.4
    F = facing(X, 0.5, 1, 0)
    M = 16.6
    # The marble: three doors, the middle one under a round head as high as the marble goes.
    for s0, s1, mid, half, spring, foot in ((-9.5, 9.5, 0, 2.3, 10.4, 0.8), (-18.8, -9.5, -14.9, 1.55, 6.8, 0.8), (9.5, 18.8, 14.9, 1.55, 6.8, 0.8)):
        k.arch(white, F, s0, s1, 0, M, mid, half, spring, foot, 1.6, 12)
        k.poly(door, F(mid - half, foot, -1.4), F(mid + half, foot, -1.4), F(mid + half, spring - 0.6, -1.4), F(mid - half, spring - 0.6, -1.4))
        k.poly(pink, *[F(mid + q, y, -1.3) for q, y in [(-half, spring - 0.6), (half, spring - 0.6)] + [(half * math.cos(math.pi * i / 10), spring + half * math.sin(math.pi * i / 10)) for i in range(11)]])
        k.box(white, (2 * half + 1.2, 0.6, 0.6), (mid, spring - 0.9, -0.9), F)
        for q, d in ((half + 0.35, 0.55), (half + 1.1, 0.85), (half + 1.9, 0.55)):
            for e in (-1, 1):
                k.column(white, F, mid + e * q, d * 0.5, foot, spring, 0.3, 6)
            k.pipe(white if q < half + 1.5 else pink, [F(mid - q * math.cos(math.pi * i / 12), spring + q * math.sin(math.pi * i / 12), d * 0.5) for i in range(13)], 0.3, 5, caps=False)
        if mid:
            k.pipe(white, [F(mid - 4.0, spring + 1.2, 0.3), F(mid, spring + 7.4, 0.3), F(mid + 4.0, spring + 1.2, 0.3)], 0.3, 5)
    for s0, s1 in ((-30.4, -18.8), (18.8, 29.6)):
        wall(k, white, F, s0, s1, 0, M, 0, 4)
    for s in (-29.8, -18.8, -9.5, 9.5, 18.8, 29.0):
        upright(k, white, F, s, 0, M, 1.7, 0, 0.8)
        for y in (3.0, 6.6, 12.0):
            k.poly(pink, F(s - 0.5, y, 0.84), F(s + 0.5, y, 0.84), F(s + 0.5, y + 2.4, 0.84), F(s - 0.5, y + 2.4, 0.84))
    for y, h, d in ((0, 0.9, 1.5), (0.9, 0.5, 1.15), (5.6, 0.35, 0.35), (10.8, 0.45, 0.45), (M - 0.7, 0.7, 0.55)):
        for s0, s1 in ((-30.6, -18.4), (18.4, 29.8), (-12.0, -4.6), (4.6, 12.0)) if y < 9 else ((-30.6, -17), (17, 29.8), (-12.8, -5), (5, 12.8)) if y < 14 else ((-30.6, -4.6), (4.6, 29.8)):
            ledge(k, white, F, s0, s1, y, h, 0, d)
    for s0, s1 in ((-28.8, -19.8), (19.8, 28.0), (-8.4, -4.9), (4.9, 8.4)):
        for s in spread(s0, s1, 2.0):
            for y0, y1 in ((2.2, 5.0), (6.6, 10.2), (11.8, 15.4)):
                k.poly(pink, F(s - 0.6, y0, 0.06), F(s + 0.6, y0, 0.06), F(s + 0.6, y1, 0.06), F(s - 0.6, y1, 0.06))
    for i, (d, w) in enumerate(((3.4, 33.5), (2.6, 32.5), (1.8, 31.5))):
        k.box(white, (2 * w, 0.24 * (i + 1), 2.0), (-0.4, 0, 0.8 + d - 1), F)
    # The bare brick, stepping up to its gable; the edges of courses left sticking out to hold more marble.
    face = ((-9.5, 9.5, 46.0, 46.0), (-18.8, -9.5, 33.5, 38.6), (9.5, 18.8, 38.6, 33.5), (-28.6, -18.8, 22.6, 27.6), (18.8, 27.8, 27.6, 22.6))
    top = lambda s: next(mix(y0, y1, (s - s0) / (s1 - s0)) for s0, s1, y0, y1 in face if s0 <= s <= s1)  # noqa: E731
    for s0, s1, y0, y1 in face:
        n = max(2, round((s1 - s0) / 4))
        cuts = [mix(s0, s1, i / n) for i in range(n + 1)]
        k.grid(rough, [[F(s, mix(M, mix(y0, y1, (s - s0) / (s1 - s0)), t), -0.25) for s in cuts] for t in (0, 0.2, 0.4, 0.6, 0.8, 1)], angle=20)
    k.poly(rough, F(-9.5, 46, -0.25), F(9.5, 46, -0.25), F(0, 51, -0.25))
    for j in range(24):
        y = M + 1.1 + j * 1.25
        for s0, s1, y0, y1 in face:
            if y < min(y0, y1) - 0.4:
                ledge(k, rough, F, s0 + 0.3, s1 - 0.3, y, 0.2, -0.25, -0.08)
    for _ in range(150):
        s = rnd.uniform(-27.5, 27)
        y = M + 1.75 + 2.5 * rnd.randrange(12)
        if y < top(s) - 1 and not (abs(s) < 2.8 and 28 < y < 40.5):
            k.poly(dark, *[F(s + a, y + b, -0.2) for a, b in ((-0.2, 0), (0.2, 0), (0.2, 0.42), (-0.2, 0.42))])
    for s, y in ((-28.6, 22.6), (-18.8, 33.5), (-9.5, 46), (9.5, 46), (18.8, 33.5), (27.8, 22.6)):
        upright(k, rough, F, s + (0.6 if s < 0 else -0.6), M, y, 1.2, -0.25, 0.25)
    for a, b in (((-9.9, 45.9), (0, 51.2)), ((9.9, 45.9), (0, 51.2)), ((-19.1, 33.4), (-9.5, 38.8)), ((19.1, 33.4), (9.5, 38.8)), ((-28.9, 22.5), (-18.8, 27.8)), ((28.1, 22.5), (18.8, 27.8))):
        k.pipe(p["terra"], [F(a[0], a[1], -0.1), F(b[0], b[1], -0.1)], 0.42, 4)
    k.poly(pane, *pointed(F, 0, 29.6, 39.6, 2.15, -0.18, 5))
    ogee(k, rough, F, 0, 29.6, 39.6, 2.15, 0.7, 0.05, 5)
    for s in (-0.7, 0.7):
        upright(k, dark, F, s, 29.6, 38.0, 0.12, -0.2, -0.1)
    for s, r in ((0, 5.6), (-14.4, 3.7), (14.4, 3.7)):
        k.pipe(p["terra"], [F(s - r * math.cos(math.pi * i / 12), M + 0.2 + r * (1.05 if s else 1.25) * math.sin(math.pi * i / 12), -0.1) for i in range(13)], 0.3, 4, caps=False)
    k.pipe(white, [F(0, 51, -0.4), F(0, 53.6, -0.4)], 0.12, 5)
    k.pipe(white, [F(-0.8, 52.8, -0.4), F(0.8, 52.8, -0.4)], 0.1, 5)
    # Behind it: the nave, the aisles, eleven chapels a side, each with its gable, its window and a buttress between.
    B, N = -55.5, 11
    for e in (-1, 1):
        W = 30.9 if e > 0 else 30.6
        H = facing(0, 0.5 + e * (W - 0.5 * 0), 0, e)
        q = -1 if e > 0 else 1
        w = (X - 1 - B) / N
        for i in range(N):
            c = mix(X - 1, B, (i + 0.5) / N)
            s = q * c
            wall(k, brick, H, s - w / 2, s + w / 2, 0, 19.5, 0, 4)
            k.poly(brick, H(s - w / 2, 19.5), H(s + w / 2, 19.5), H(s, 24.2))
            for u in (-1, 1):
                k.poly(tile, H(s + u * (w / 2 + 0.1), 19.4, 0.5), H(s, 24.5, 0.5), H(s, 24.5, -12.2), H(s + u * (w / 2 + 0.1), 19.4, -12.2))
            k.poly(pane, *pointed(H, s, 6.5, 17.6, 1.9, 0.05))
            ogee(k, white, H, s, 6.5, 17.6, 1.9, 0.4, 0.22)
            upright(k, white, H, s, 6.5, 14.8, 0.3, 0.04, 0.16)
            k.poly(white, *[H(s + 0.8 * math.cos(TAU * j / 10), 15.2 + 0.8 * math.sin(TAU * j / 10), 0.1) for j in range(10)])
            k.poly(pane, *[H(s + 0.55 * math.cos(TAU * j / 10), 15.2 + 0.55 * math.sin(TAU * j / 10), 0.14) for j in range(10)])
            k.box(white, (4.8, 0.4, 0.6), (s, 6.1, 0.2), H)
        for i in range(N + 1):
            s = q * mix(X - 1.4, B + 0.7, i / N)
            k.box(brick, (1.5, 17.0, 1.7), (s, 0, 0.6), H)
            k.box(white, (1.8, 4.6, 2.1), (s, 0, 0.6), H)
            k.grid(tile, [[H(s + u, 17.0, 1.55) for u in (-0.85, 0.85)], [H(s + u, 19.6, -0.1) for u in (-0.85, 0.85)]], angle=20)
        ledge(k, white, H, q * (X - 1) if q < 0 else B, q * B if q < 0 else X - 1, 3.4, 0.5, 0, 0.35)
        A, V = facing(0, 0.5 + e * 18.7, 0, e), facing(0, 0.5 + e * 9.4, 0, e)
        ends = (q * (X - 0.6), q * B)
        s0, s1 = min(ends), max(ends)
        wall(k, brick, A, s0, s1, 22, 33.5, 0, 6)
        wall(k, brick, V, s0, s1, 36, 46, 0, 6)
        k.poly(tile, A(s0, 33.4, 0.7), A(s1, 33.4, 0.7), V(s1, 38.7), V(s0, 38.7))
        k.poly(tile, V(s0, 45.9, 0.7), V(s1, 45.9, 0.7), V(s1, 51, -9.4), V(s0, 51, -9.4))
        for G, y, r in ((A, 29.6, 1.3), (V, 42.4, 1.3)):
            for i in range(N):
                s = q * mix(X - 1, B, (i + 0.5) / N)
                k.poly(pane, *[G(s + r * math.cos(TAU * j / 12), y + r * math.sin(TAU * j / 12), 0.06) for j in range(12)])
                k.pipe(p["terra"], [G(s + r * 1.12 * math.cos(TAU * j / 8), y + r * 1.12 * math.sin(TAU * j / 8), 0.08) for j in range(9)], 0.2, 3, caps=False)
                upright(k, brick, G, s + w / 2, 27 if G is A else 38, 33.3 if G is A else 45.8, 1.0, 0, 0.6)
    # Its far end, the round chapel behind the altar, the bell tower.
    R = facing(B, 0.5, -1, 0)
    wall(k, brick, R, -31, 31, 0, 22, 0, 5)
    for s0, s1, y in ((-9.4, 9.4, 46), (-18.7, -9.4, 33.5), (9.4, 18.7, 33.5)):
        wall(k, brick, R, s0, s1, 22, y, 0, 5)
    k.poly(brick, R(-9.4, 46), R(9.4, 46), R(0, 51))
    for e in (-1, 1):
        k.poly(brick, R(e * 9.4, 33.5), R(e * 18.7, 33.5), R(e * 9.4, 38.7))
    apse = [(B + 0.5, 10.6), (-62.5, 10.6), (-67.6, 9.1), (-71.2, 4.4), (-71.8, -1.8), (-68.2, -6.8), (-62.4, -8.6), (B + 0.5, -8.6)]
    for G, h in list(edges(apse))[:-1]:
        wall(k, brick, G, -h, h, 0, 39.4, 0, 4)
        ledge(k, p["terra"], G, -h, h, 38.7, 0.7, 0, 0.35)
        for y in range(5, 36, 5):
            for s in spread(-h, h, 2.4):
                k.poly(dark, *[G(s + a, y + b, 0.05) for a, b in ((-0.17, 0), (0.17, 0), (0.17, 0.36), (-0.17, 0.36))])
    eave = inward(apse, -0.7)
    for a, b in zip(eave[:-1], eave[1:]):
        k.poly(tile, (a[0], 39.4, a[1]), (b[0], 39.4, b[1]), (B + 0.4, 43.0, 1.0))
    c = (-62.6, -28.0)
    for name, G, h in onto(c[0] - 3.9, c[0] + 3.9, c[1] - 3.9, c[1] + 3.9):
        wall(k, brick, G, -h, h, 0, 63.0, 0, 5)
        for y in (24, 36, 47.4, 62.4):
            ledge(k, p["terra"], G, -h, h, y, 0.5, 0, 0.25)
        for y, r in ((28, 0.55), (40, 0.6)):
            for s in (-1.4, 1.4):
                bowed(k, dark, p["terra"], G, s, y, y + 3.4, r, 0.18, False, 6)
        k.poly(dark, *pointed(G, 0, 51.6, 59.4, 1.9))
        ogee(k, p["terra"], G, 0, 51.6, 59.4, 1.9, 0.4, 0.2)
        upright(k, white, G, 0, 51.6, 57.4, 0.32, 0, 0.16)
        for s in (-h + 0.5, h - 0.5):
            upright(k, brick, G, s, 0, 63, 1.0, 0, 0.22)
    k.turned(tile, [(5.9, 62.9), (0.05, 65.6)], 4, (c[0], 0, c[1]), turn=math.pi / 4, angle=20)
    return k.node("san-petronio", 7.0, 0.45, 12, broad=True)


# ------------------------------------------------------------------------ the town hall
def crenel(k, m, F, half, y, high=1.7):
    """Battlements on little corbels, walled up between long ago."""
    for s in spread(-half, half, 1.3):
        k.grid(m, [[F(s + a, q, d) for a in (-0.18, 0.18)] for q, d in ((y - 1.5, 0), (y - 0.7, 0.32), (y, 0.55))], angle=30)
    k.grid(m, [[F(s, q, d) for s in (-half - 0.5, half + 0.5)] for q, d in ((y - 0.25, 0.1), (y - 0.25, 0.6), (y + 1.2, 0.6), (y + 1.2, 0.1))], angle=20)
    G = lambda s, q, d=0.0: F(s, q, d + 0.6)  # noqa: E731
    tails(k, m, G, half + 0.5, y + 1.15, 0, 1.6, 0.9, high, 0.5)


def palazzo_accursio():
    # x east over the Piazza Maggiore, z south; its long front at 0, the clock tower at its south end. The notaries' palace stands on the corner beyond.
    k = Kit()
    p = paints()
    brick, red, white, dark, tile, terra = mat("ac_brick", 0xB37E5E, 0.95), mat("ac_red", 0xA5654C, 0.94), mat("ac_white", 0xD9CEB8, 0.85), p["dark"], p["tile"], p["terra"]
    copper, bronze, gold = mat("ac_copper", 0x7FAA98, 0.7), mat("ac_bronze", 0x4C5A50, 0.5, 0.5), mat("ac_gold", 0xC9A03C, 0.35, 0.8)
    face = mat("ac_face", 0xE2D9C6, 0.7)
    F = facing(0, 0, 1, 0)
    # (From the south end: six pointed arches under two rows of windows.)
    S0, S1, P1, N1 = 42.6, 2.6, -7.4, -42.6
    w = (S0 - S1) / 6
    for i in range(6):
        s = S0 - (i + 0.5) * w
        k.arch(brick, F, s - w / 2, s + w / 2, 0, 9.4, s, 2.15, 4.5, 0, 4.2, 8, None, None, rise=1.25)
        voussoirs(k, terra, brick, F, s, 2.15, 4.5, 0.45, 0.08, 9, 1.25)
        k.box(white, (w - 4.3, 0.5, 0.5), (s + w / 2, 4.1, 0), F)
        for y in (11.4, 18.4):
            k.poly(dark, *pointed(F, s, y, y + 3.4, 1.15))
            ogee(k, terra, F, s, y, y + 3.4, 1.15, 0.4, 0.14)
            k.box(white, (3.2, 0.3, 0.4), (s, y - 0.3, 0.1), F)
            upright(k, white, F, s, y, y + 3.0, 0.14, 0.04, 0.14)
    wall(k, dark, facing(-4.2, (S0 + S1) / 2, 1, 0), -20, 20, 0, 7.4, 0, 20)
    k.poly(terra, (0, 7.4, S1), (0, 7.4, S0), (-4.2, 7.4, S0), (-4.2, 7.4, S1))
    wall(k, brick, F, S1, S0, 9.4, 25.2, 0, 4)
    ledge(k, terra, F, S1, S0, 9.5, 0.35, 0, 0.2)
    ledge(k, terra, F, S1, S0, 17.2, 0.3, 0, 0.16)
    crenel(k, brick, facing(0, (S0 + P1) / 2, 1, 0), (S0 - P1) / 2, 25.2)
    # (The Madonna on the wall, between two windows.)
    k.box(terra, (2.6, 0.5, 0.7), (S1 + 6.7, 17.8, 0.3), F)
    statue(k, white, F(S1 + 6.7, 18.4, 0.5), 3.0)
    k.box(terra, (2.6, 0.5, 0.9), (S1 + 6.7, 22.6, 0.3), F)
    # The great door: columns in two orders, a balcony, the Pope in bronze.
    c = (S1 + P1) / 2
    wall(k, brick, F, P1, S1, 0, 25.2, -0.02, 4)
    k.arch(white, facing(0.5, c, 1, 0), -4.9, 4.9, 0, 10.2, 0, 2.1, 5.6, 0, 1.4, 10, (0.4, 0.15), dark)
    G = facing(0.5, c, 1, 0)
    k.arch(white, G, -4.9, 4.9, 11.6, 19.8, 0, 2.0, 16.0, 11.8, 1.1, 10, (0.35, 0.15), mat("ac_niche", 0x8F8068, 0.9))
    for y0, y1 in ((0, 10.0), (12.4, 19.6)):
        for s in (-4.2, -2.95, 2.95, 4.2):
            k.box(white, (0.95, 0.9, 0.95), (s, y0, 0.75), G)
            k.column(white, G, s, 0.75, y0 + 0.9, y1, 0.42, 8)
    for y, h, d in ((10.0, 0.5, 1.5), (10.5, 1.0, 1.9), (19.6, 0.5, 1.5), (20.1, 0.5, 1.9)):
        k.box(white, (10.6, h, d), (0, y, d / 2 - 0.3), G)
    for s in spread(-5, 5, 0.7):
        k.box(white, (0.26, 0.9, 0.26), (s, 11.5, 1.45), G)
    k.box(white, (10.4, 0.25, 0.45), (0, 12.4, 1.45), G)
    top = [(5.0 * math.cos(math.pi * i / 12) , 20.6 + 2.5 * math.sin(math.pi * i / 12)) for i in range(13)]
    k.poly(white, *[G(a, b, 0.3) for a, b in top])
    k.pipe(white, [G(a, b, 0.8) for a, b in top], 0.4, 5)
    k.box(bronze, (1.7, 0.8, 1.4), (0, 12.2, 0.4), G)
    k.turned(bronze, [(1.15, 0), (1.2, 0.8), (0.85, 1.8), (0.95, 2.7), (0.5, 3.3), (0.2, 3.45)], 10, G(0, 13.0, 0.3), (0.85, 1.0))
    k.ball(bronze, 0.42, G(0, 16.8, 0.35), (0.9, 1.1, 0.9), 8, 6)
    k.turned(bronze, [(0.44, 0), (0.4, 0.4), (0.04, 0.8)], 8, G(0, 17.0, 0.35))
    k.pipe(bronze, [G(0.8, 15.4, 0.4), G(1.35, 15.9, 1.0), G(1.4, 16.7, 1.2)], 0.2, 5)
    # The north part: a sloping foot, eight marble windows in pairs of lights under terracotta hoods.
    m = (P1 + N1) / 2
    H = facing(0, m, 1, 0)
    h = (P1 - N1) / 2
    k.grid(red, [[H(s, y, d) for s in (-h, -h / 2, 0, h / 2, h)] for y, d in ((0, 1.1), (5.2, 0.05))], angle=20)
    wall(k, red, H, -h, h, 5.2, 24.0, 0, 4)
    ledge(k, white, H, -h, h, 5.2, 0.4, 0, 0.3)
    ledge(k, terra, H, -h, h, 9.8, 0.4, 0, 0.3)
    for s in spread(-h, h, 4.4):
        k.poly(white, *pointed(H, s, 10.6, 16.4, 1.35, 0.06))
        ogee(k, terra, H, s, 10.6, 16.6, 1.4, 0.55, 0.22)
        for e in (-0.6, 0.6):
            k.poly(dark, *pointed(H, s + e, 11.0, 14.6, 0.45, 0.1, 3))
        k.poly(dark, *[H(s + 0.42 * math.cos(TAU * i / 8), 15.1 + 0.42 * math.sin(TAU * i / 8), 0.1) for i in range(8)])
        k.box(white, (1.7, 2.2, 0.12), (s, 18.9, 0.06), H)
        k.box(dark, (1.2, 1.7, 0.14), (s, 19.15, 0.08), H)
    for s in spread(-h + 2, h - 5, 7.6):
        k.box(white, (5.4, 3.2, 0.2), (s, 6.1, 0.1), H)
        k.box(mat("ac_plaque", 0xB9AE9A, 0.8), (4.8, 2.6, 0.22), (s, 6.4, 0.12), H)
    crenel(k, red, H, h - 0.2, 23.4, 1.2)
    # Behind the fronts: the wings' bodies and their tiled roofs.
    for x0, x1, z0, z1, y in ((-20.5, 0, 25, S0, 24.8), (-13.0, 0, -5, 25, 24.8), (-13.0, 0, N1, -5, 23.2)):
        for name, Q, q in onto(x0, x1, z0, z1):
            if name != "E":
                wall(k, brick, Q, -q, q, 0, y, 0, 5)
                if name != "N" or z0 < -40:
                    for u in spread(-q, q, 5.0):
                        for v in (7, 13, 19):
                            bowed(k, dark, None, Q, u, v, v + 2.4, 0.7, 0.18, False, 5)
        slated(k, tile, x0 - 0.5, x1 - 0.6, z0, z1, y + 0.1, y + 3.0, 2.0, "z" if z1 - z0 > x1 - x0 else "x")
    # The clock tower, set back over the south end.
    T = (-11.5, -0.9, 30.6, 41.2)
    for name, Q, q in onto(*T):
        wall(k, brick, Q, -q, q, 24, 38.6, 0, 4)
        if name in ("E", "N"):
            clockface(k, face, white, dark, Q, 32.0, 2.9, 0.14)
            k.grid(gold, [[Q(r * math.cos(TAU * i / 24), 32.0 + r * math.sin(TAU * i / 24), 0.2) for i in range(24)] for r in (1.75, 1.95)], True, 20)
            for i in range(12):
                a = TAU * i / 12
                k.poly(dark, *[Q(r * math.cos(a + t), 32.0 + r * math.sin(a + t), 0.2) for r, t in ((2.1, -0.05), (2.7, -0.05), (2.7, 0.05), (2.1, 0.05))])
        else:
            bowed(k, dark, terra, Q, 0, 30, 33.4, 0.9, 0.2)
        for s in spread(-q, q, 1.45):
            k.grid(brick, [[Q(s + a, y, d) for a in (-0.25, 0.25)] for y, d in ((36.6, 0), (38.0, 0.5), (39.2, 0.95))], angle=30)
            k.poly(dark, *[Q(s + 0.725 + 0.4 * math.cos(math.pi * i / 4), 38.2 + 0.5 * math.sin(math.pi * i / 4), 0.06) for i in range(5)], Q(s + 0.32, 37.0, 0.06), Q(s + 1.12, 37.0, 0.06))
        k.grid(brick, [[Q(s, y, d) for s in (-q - 0.95, q + 0.95)] for y, d in ((39.2, 0), (39.2, 0.95), (41.3, 0.95), (41.3, 0.5))], angle=20)
        ledge(k, white, Q, -q - 1, q + 1, 41.2, 0.3, 0.4, 1.1)
    cx, cz = (T[0] + T[1]) / 2, (T[2] + T[3]) / 2
    k.poly(p["way"], (T[0] - 0.9, 40.4, T[2] - 0.9), (T[1] + 0.9, 40.4, T[2] - 0.9), (T[1] + 0.9, 40.4, T[3] + 0.9), (T[0] - 0.9, 40.4, T[3] + 0.9))
    for r, y0, y1, half in ((3.5, 40.4, 46.6, 0.85), (1.75, 48.6, 52.4, 0.42)):
        for i in range(8):
            a = TAU * (i + 0.5) / 8
            Q = facing(cx + r * math.cos(a), cz + r * math.sin(a), math.cos(a), math.sin(a))
            q = r * math.tan(math.pi / 8)
            wall(k, brick if r > 2 else white, Q, -q, q, y0, y1, 0, 6)
            bowed(k, dark, white, Q, 0, y0 + (y1 - y0) * 0.25, y1 - 0.9, half, 0.2, False, 6)
            ledge(k, white, Q, -q - 0.2, q + 0.2, y1 - 0.4, 0.5, 0, 0.45)
            upright(k, white, Q, -q, y0, y1 - 0.4, 0.4, 0, 0.16)
    k.turned(copper, [(4.1, 46.6), (3.7, 47.6), (2.4, 48.5), (2.0, 49.0)], 16, (cx, 0, cz))
    k.turned(copper, [(2.1, 52.4), (1.8, 53.2), (0.9, 54.2), (0.3, 55.2), (0.08, 56.6)], 12, (cx, 0, cz))
    k.ball(gold, 0.4, (cx, 57.0, cz), segs=8, rings=6)
    k.pipe(dark, [(cx, 57.2, cz), (cx, 59.4, cz)], 0.07, 4)
    # The notaries' palace: battlements, six pointed windows in pairs of lights.
    A = (5.8, 32.6, 43.8, 65.5)
    for name, Q, q in onto(*A):
        front = name in ("N", "E")
        n = max(3, round(q * 2 / 4.4))
        if front:
            for i in range(n):
                s = mix(-q, q, (i + 0.5) / n)
                k.arch(brick, Q, s - q / n, s + q / n, 0, 5.4, s, 1.35, 3.0, 0, 0.6, 6, None, dark, rise=1.2)
            k.grid(mat("ac_awning", 0x5B4638, 0.9), [[Q(s, y, d) for s in (-q, q)] for y, d in ((4.1, 0.05), (3.6, 1.7))], angle=20)
        wall(k, brick, Q, -q, q, 5.4 if front else 0, 19.6, 0, 4)
        for s in [mix(-q, q, (i + 0.5) / n) for i in range(n)]:
            bowed(k, dark, terra, Q, s, 6.8, 9.0, 0.65, 0.2, True, 5)
            k.poly(terra, *pointed(Q, s, 11.8, 16.6, 1.45, 0.06))
            ogee(k, terra, Q, s, 11.8, 16.6, 1.45, 0.4, 0.2)
            for e in (-0.65, 0.65):
                k.poly(dark, *pointed(Q, s + e, 12.1, 15.0, 0.5, 0.1, 3))
            upright(k, white, Q, s, 11.9, 14.2, 0.16, 0.08, 0.2)
        ledge(k, white, Q, -q, q, 11.0, 0.3, 0, 0.2)
        ledge(k, terra, Q, -q - 0.2, q + 0.2, 19.2, 0.5, 0, 0.35)
        tails(k, brick, Q, q, 19.6, 0.15, 1.3, 1.0, 1.9, 0.5)
    slated(k, tile, A[0] + 0.8, A[1] - 0.8, A[2] + 0.8, A[3] - 0.8, 19.0, 21.0, 6, "x")
    return k.node("palazzo-accursio", 6.0, 0.45, 12, broad=True)


# ------------------------------------------------------------------------ King Enzo's palace
def palazzo_re_enzo():
    # x north, z east; the Podesta's hall looks south ( -x ) over the Piazza Maggiore, the old palace west ( -z ) over Neptune.
    k = Kit()
    p = paints()
    brick, stone, dark, tile, white, terra = mat("re_brick", 0xB58B66, 0.95), mat("re_stone", 0xC2A983, 0.93), p["dark"], p["tile"], p["white"], p["terra"]
    pane = mat("re_pane", 0x4A5257, 0.3)
    # The Podesta's hall: nine arches between half columns, tall round windows over them, deep eaves.
    x0, x1, z0, z1 = -33.8, -15.8, -32.8, 31.7
    F = facing(x0, (z0 + z1) / 2, -1, 0)
    h = (z1 - z0) / 2
    w = 2 * h / 9
    for i in range(9):
        s = mix(-h, h, (i + 0.5) / 9)
        r = 2.75 if i == 4 else 2.45
        k.arch(stone, F, s - w / 2, s + w / 2, 0, 11.2, s, r, 6.0, 0, 4.0, 10, (0.45, 0.15), None)
        k.arch(stone, F, s - w / 2, s + w / 2, 12.6, 21.6, s, 1.55, 17.4, 13.4, 0.5, 10, (0.3, 0.14), pane)
        for q in (-0.55, 0.55):
            upright(k, white, F, s + q, 13.4, 18.4, 0.14, -0.45, -0.3)
        k.poly(dark, *[F(s + w / 2 * (1 if i < 8 else -1) + 0.55 * math.cos(TAU * j / 10), 20.0 + 0.55 * math.sin(TAU * j / 10), 0.24) for j in range(10)])
    for i in range(10):
        s = mix(-h, h, i / 9)
        k.column(stone, F, s, 0.15, 0.8, 10.6, 0.6, 8)
        k.box(stone, (1.7, 0.8, 1.2), (s, 0, 0.3), F)
        upright(k, stone, F, s, 12.6, 19.0, 0.9, 0, 0.22)
    wall(k, mat("re_shop", 0x57412F, 0.9), facing(x0 + 4.0, (z0 + z1) / 2, -1, 0), -h, h, 0, 9.4, 0, 8)
    for y, t, d in ((11.0, 0.5, 0.75), (11.5, 0.4, 1.1), (12.3, 0.3, 0.9), (13.0, 0.25, 1.0), (21.4, 0.5, 0.5)):
        ledge(k, stone, F, -h - 0.3, h + 0.3, y, t, 0, d)
    for s in spread(-h, h, 0.9):
        k.box(stone, (0.3, 1.1, 0.25), (s, 11.9, 0.85), F)
    for name, Q, q in onto(x0, x1, z0, z1):
        if name == "W":
            continue
        end = name in ("N", "S")
        if end:
            k.arch(stone, Q, -q, q, 0, 11.2, 1.5 if name == "N" else -1.5, 3.2, 5.6, 0, 1.0, 10, (0.5, 0.15), dark)
            for s in (-4.5, 0.6, 5.2):
                k.arch(stone, Q, s - 2.4, s + 2.4, 12.6, 21.6, s, 1.5, 17.4, 13.4, 0.5, 8, (0.3, 0.14), pane)
            wall(k, brick, Q, -q, q, 11.2, 22.4, -0.1, 4)
            ledge(k, stone, Q, -q, q, 11.0, 0.9, 0, 0.9)
        else:
            wall(k, brick, Q, -q, q, 0, 22.4, 0, 5)
    e = 1.9
    k.poly(p["timber"], (x0 - e, 22.3, z0 - e), (x1 + e, 22.3, z0 - e), (x1 + e, 22.3, z1 + e), (x0 - e, 22.3, z1 + e))
    slated(k, tile, x0 - e, x1 + e, z0 - e, z1 + e, 22.4, 27.6, 10, "z")
    for name, Q, q in onto(x0 - e, x1 + e, z0 - e, z1 + e):
        k.poly(p["timber"], Q(-q, 22.05), Q(q, 22.05), Q(q, 22.42), Q(-q, 22.42))
    # The Arengo's tower over the vault where its two streets cross.
    cx, cz = -15.2, -0.9
    for name, Q, q in onto(cx - 3.7, cx + 3.7, cz - 3.9, cz + 3.9):
        wall(k, brick, Q, -q, q, 14, 36.6, 0, 4)
        for i in range(3):
            s = mix(-2.6, 2.6, (i + 0.5) / 3)
            k.arch(brick, Q, s - 0.87, s + 0.87, 36.6, 41.6, s, 0.68, 39.6, 36.9, 0.6, 6, None, dark)
        for s0, s1 in ((-q, -2.6), (2.6, q)):
            wall(k, brick, Q, s0, s1, 36.6, 41.6, 0, 4)
        for y in (36.2, 41.4):
            ledge(k, terra, Q, -q - 0.1, q + 0.1, y, 0.45, 0, 0.28)
        k.poly(dark, Q(-0.3, 29, 0.05), Q(0.3, 29, 0.05), Q(0.3, 31, 0.05), Q(-0.3, 31, 0.05))
        tails(k, brick, Q, q, 41.8, 0.1, 1.0, 0.8, 1.7, 0.45)
    k.poly(p["way"], (cx - 3.6, 41.8, cz - 3.8), (cx + 3.6, 41.8, cz - 3.8), (cx + 3.6, 41.8, cz + 3.8), (cx - 3.6, 41.8, cz + 3.8))
    # The palace the king was shut up in: a tall block at the north, its battlements rising to the middle.
    X0, X1, Z0, Z1 = 10.2, 30.6, -33.0, -4.0
    for name, Q, q in onto(X0, X1, Z0, Z1):
        wall(k, brick, Q, -q, q, 0, 24.4, 0, 4)
        for s in spread(-q + 1, q - 1, 6.0):
            k.poly(terra, *pointed(Q, s, 16.4, 20.8, 1.55, 0.06))
            ogee(k, terra, Q, s, 16.4, 20.8, 1.55, 0.35, 0.18)
            for u in (-0.72, 0.72):
                k.poly(dark, *pointed(Q, s + u, 16.6, 19.2, 0.52, 0.1, 3))
            upright(k, white, Q, s, 16.6, 18.6, 0.16, 0.08, 0.2)
            bowed(k, dark, terra, Q, s, 11.0, 13.2, 0.6, 0.18, False, 5)
            bowed(k, dark, terra, Q, s, 6.4, 8.0, 0.55, 0.18, False, 5)
            k.arch(brick, facing(Q(s, 0, 0.12)[0], Q(s, 0, 0.12)[2], Q(0, 0, 1)[0] - Q(0, 0, 0)[0], Q(0, 0, 1)[2] - Q(0, 0, 0)[2]), -1.9, 1.9, 0, 5.0, 0, 1.45, 2.8, 0, 0.3, 6, None, dark)
        n = 9 if q > 12 else 7
        for i in range(n):
            s = mix(-q, q, (i + 0.5) / n)
            up = (1 - abs(2 * (i + 0.5) / n - 1)) * 2.6 if name in ("N", "S") else 0
            wide = 2 * q / n
            k.poly(brick, *[Q(s + a, y, 0) for a, y in ((-wide / 2, 24.4), (wide / 2, 24.4), (wide / 2, 24.6 + up), (-wide / 2, 24.6 + up))])
            G = facing(Q(s, 0, 0)[0], Q(s, 0, 0)[2], Q(0, 0, 1)[0] - Q(0, 0, 0)[0], Q(0, 0, 1)[2] - Q(0, 0, 0)[2])
            tails(k, brick, G, wide / 2, 24.55 + up, 0, 9, 1.1, 2.0, 0.55)
    slated(k, tile, X0 + 0.7, X1 - 0.7, Z0 + 0.7, Z1 - 0.7, 23.8, 26.6, 0, "z")
    # The wall before its court, the gate up its steps; the loggia behind, five round arches under battlements.
    Q = facing(-2.8, -33.0, 0, -1)
    k.arch(brick, Q, -13.0, 13.0, 0, 9.6, 1.5, 1.8, 3.4, 0.9, 1.0, 8, (0.4, 0.14), mat("re_gate", 0x4A3324, 0.85), rise=1.35)
    ledge(k, stone, Q, -13, 13, 9.4, 0.4, -0.6, 0.2)
    wall(k, brick, facing(-2.8, -32.2, 0, 1), -13, 13, 8.6, 9.6, 0, 6)
    for i in range(4):
        k.box(white, (9.0 - i * 1.2, 0.23 * (i + 1), 0.45), (1.5, 0, 2.0 - i * 0.45), Q)
    for s in (-8.4, -5.4, 7.0, 10.0):
        k.box(white, (1.9, 1.5, 0.12), (s, 5.6, 0.06), Q)
    k.poly(p["way"], (-15.8, 8.6, -33), (10.2, 8.6, -33), (10.2, 8.6, -17.5), (-15.8, 8.6, -17.5))
    L = facing(-2.8, -17.5, 0, -1)
    for i in range(5):
        s = mix(-13, 13, (i + 0.5) / 5)
        k.arch(brick, L, s - 2.6, s + 2.6, 8.6, 16.4, s, 2.1, 11.6, 8.6, 1.2, 10, (0.3, 0.1), dark)
    wall(k, brick, L, -13, 13, 16.4, 17.4, 0, 6)
    ledge(k, terra, L, -13, 13, 16.6, 0.4, 0, 0.25)
    tails(k, brick, L, 13, 17.4, 0.05, 1.3, 0.9, 1.8, 0.5)
    # The rest: the range to the east, its tower on the corner.
    for a0, a1, b0, b1, y in ((-15.8, 10.2, -17.4, -4.0, 16.8), (-15.4, 12.4, -4.0, 13.2, 17.2), (-15.4, 4.9, 13.2, 19.2, 17.2)):
        cube(k, brick, a0, a1, b0, b1, 0, y, 5, False)
        slated(k, tile, a0, a1, b0, b1, y, y + 2.6, 3, "x")
    for name, Q, q in onto(4.6, 12.4, 13.0, 20.0):
        wall(k, brick, Q, -q, q, 0, 24.6, 0, 4)
        for y in (6, 11.4, 17):
            bowed(k, dark, terra, Q, 0, y, y + 2.6, 0.75, 0.2, False, 6)
        ledge(k, terra, Q, -q, q, 24.0, 0.4, 0, 0.24)
        tails(k, brick, Q, q, 24.6, 0, 1.1, 0.9, 1.7, 0.5)
    for name, Q, q in onto(-15.4, 12.4, 13.2, 19.2):
        if name == "S":
            for s in spread(-q + 1, 5, 5.0):
                for y in (6.2, 11.6):
                    bowed(k, dark, terra, Q, s, y, y + 2.6, 0.8, 0.2, False, 6)
    # Neptune's fountain, out in his own square: steps, a marble basin, bronze boys round a marble block, the god on top with his trident.
    marble, bronze, water = mat("re_marble", 0xD9D3C6, 0.7), mat("re_bronze", 0x3E4A42, 0.45, 0.55), mat("re_water", 0x5D7F86, 0.12, 0.2)
    fx, fz = -15.9, -49.5
    for i, r in enumerate((6.6, 6.1, 5.6)):
        k.turned(marble, [(r, 0), (r, 0.18 * (i + 1)), (0.1, 0.18 * (i + 1))], 8, (fx, 0, fz), turn=math.pi / 8, angle=20)
    k.turned(marble, [(4.9, 0.5), (4.9, 1.5), (5.2, 1.6), (5.2, 1.85), (4.6, 1.85), (4.6, 1.3)], 8, (fx, 0, fz), turn=math.pi / 8, angle=20)
    k.turned(water, [(4.7, 1.55), (0.1, 1.55)], 8, (fx, 0, fz), turn=math.pi / 8)
    k.turned(marble, [(2.4, 1.4), (2.3, 2.6), (2.7, 2.8), (2.6, 3.1), (1.75, 3.3), (1.55, 4.9), (1.95, 5.1), (1.9, 5.35), (1.1, 5.6), (1.0, 6.1)], 4, (fx, 0, fz), turn=math.pi / 4, angle=20)
    for i in range(4):
        a = TAU * i / 4 + math.pi / 4
        k.turned(bronze, [(0.5, 0), (0.62, 0.5), (0.4, 1.1), (0.5, 1.5), (0.24, 1.9), (0.26, 2.2), (0.05, 2.45)], 8, (fx + 2.7 * math.cos(a), 1.5, fz + 2.7 * math.sin(a)))
        k.turned(bronze, [(0.34, 0), (0.36, 0.5), (0.22, 0.85), (0.24, 1.1), (0.04, 1.35)], 6, (fx + 1.5 * math.cos(a), 5.3, fz + 1.5 * math.sin(a)))
        b = TAU * i / 4
        k.turned(bronze, [(0.2, 0), (0.85, 0.35), (0.95, 0.55), (0.1, 0.4)], 8, (fx + 2.1 * math.cos(b), 3.1, fz + 2.1 * math.sin(b)))
    P = lambda u, y, v: (fx - v, 6.1 + y, fz + u)  # noqa: E731
    for u, v, kx in ((-0.28, 0.0, 0.04), (0.34, 0.12, 0.22)):
        k.pipe(bronze, [P(u * 1.1, 0, v), P(u * 1.05, 0.85, v + kx), P(u * 0.55, 1.75, 0)], [0.15, 0.2, 0.28], 7)
    k.pipe(bronze, [P(0, 1.6, 0), P(0.03, 2.1, 0.02), P(0.05, 2.75, 0.05), P(0.05, 3.05, 0.05)], [0.32, 0.3, 0.42, 0.18], 8)
    k.ball(bronze, 0.24, P(0.05, 3.42, 0.08), (1, 1.2, 1), 8, 6)
    k.pipe(bronze, [P(0.42, 2.85, 0.05), P(0.85, 2.6, 0.25), P(1.35, 2.85, 0.6)], [0.17, 0.13, 0.1], 6)
    k.pipe(bronze, [P(-0.34, 2.85, 0.05), P(-0.75, 2.35, 0.0), P(-0.72, 1.85, 0.25)], [0.17, 0.13, 0.1], 6)
    k.pipe(bronze, [P(-0.75, 0.2, 0.3), P(-0.7, 4.0, 0.2)], 0.05, 5)
    for u in (-0.22, 0, 0.22):
        k.pipe(bronze, [P(-0.7 + u * 0.3, 3.8, 0.2), P(-0.7 + u, 4.0, 0.2), P(-0.7 + u, 4.5, 0.2)], 0.04, 4)
    return k.node("palazzo-re-enzo", 6.0, 0.45, 12, broad=True)


# ------------------------------------------------------------------------ San Luca on its hill
def san_luca():
    # x west, its front over the gardens; z north. 0 the middle of its oval drum. A curved loggia over a plain foot, an arm to a pavilion at either side, the dome behind.
    k = Kit()
    p = paints()
    wash, trim, deep, dark, tile = mat("sl_wash", 0xC98458, 0.93), mat("sl_trim", 0xDDB88C, 0.9), mat("sl_deep", 0xA9603C, 0.95), p["dark"], p["tile"]
    lead, white = mat("sl_lead", 0x9DB0A4, 0.7), p["white"]
    A, B, N = 26.0, 19.6, 11
    ring = [(A * math.cos(t), B * math.sin(t)) for t in (mix(-math.pi / 2, math.pi / 2, i / N) for i in range(N + 1))]
    for i, (a, b) in enumerate(zip(ring, ring[1:])):
        l = math.dist(a, b)
        F = facing((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (b[1] - a[1]) / l, (a[0] - b[0]) / l)
        h = l / 2
        wall(k, wash, F, -h, h, 0, 8.0, 0, 4)
        for y, t, d in ((0, 1.0, 0.25), (7.4, 0.35, 0.3), (7.75, 0.5, 0.6)):
            ledge(k, trim, F, -h - 0.05, h + 0.05, y, t, 0, d)
        for y, z in ((2.0, 3.5), (5.0, 6.6)):
            k.box(trim, (1.5, z - y + 0.4, 0.1), (0, y - 0.2, 0.05), F)
            k.box(dark, (1.05, z - y, 0.12), (0, y, 0.06), F)
        # (The loggia: pairs of columns before a red wall, a balustrade.)
        G = lambda s, y, d=0.0, F=F: F(s, y, d - 3.0)  # noqa: E731
        wall(k, deep, G, -h, h, 8.2, 16.0, 0, 5)
        k.poly(p["way"], F(-h, 8.25, 0), F(h, 8.25, 0), F(h, 8.25, -3.2), F(-h, 8.25, -3.2))
        k.poly(trim, F(-h, 15.6, 0), F(h, 15.6, 0), F(h, 15.6, -3.2), F(-h, 15.6, -3.2))
        for s in (-h + 0.5, 0, h - 0.5) if i != N // 2 else ():
            k.column(trim, F, s, -0.5, 9.2, 15.6, 0.36, 7)
        ledge(k, trim, F, -h, h, 8.3, 0.9, -0.5, -0.05)
        k.grid(trim, [[F(s, y, d) for s in (-h - 0.05, h + 0.05)] for y, d in ((15.6, -1.0), (15.6, 0.1), (16.7, 0.1), (16.8, 0.7), (17.4, 0.8), (17.4, -0.4))], angle=20)
        k.grid(tile, [[F(-h, 17.3, 0), F(h, 17.3, 0)], [(a[0] * 0.8, 19.4, a[1] * 0.84), (b[0] * 0.8, 19.4, b[1] * 0.84)]], angle=20)
        if i in (0, 2, 4, 6, 8, 10):
            k.turned(trim, [(0.42, 17.4), (0.42, 18.1), (0.2, 18.4), (0.42, 18.9), (0.05, 19.9)], 6, F(0, 0, -0.2))
    # (The middle: a tall arch under a gable.)
    F = facing(29.0, 0, 1, 0)
    k.arch(wash, F, -5.6, 5.6, 8.0, 16.2, 0, 2.5, 12.6, 8.4, 1.4, 12, (0.45, 0.18), None)
    k.arch(wash, F, -5.6, 5.6, 0, 8.0, 0, 1.3, 3.6, 0, 0.9, 8, (0.3, 0.12), dark)
    k.poly(deep, F(-5, 8.4, -4.2), F(5, 8.4, -4.2), F(5, 16, -4.2), F(-5, 16, -4.2))
    for name, Q, q in onto(22.0, 29.0, -5.6, 5.6):
        for y, t, d in ((0, 1.0, 0.3), (7.4, 0.35, 0.3), (7.75, 0.5, 0.7), (16.0, 1.0, 0.2), (17.0, 0.6, 0.9)):
            ledge(k, trim, Q, -q - 0.2, q + 0.2, y, t, 0, d)
        if name in ("N", "S"):
            wall(k, wash, Q, -q, q, 0, 16.4, 0, 4)
    for s in (-5.0, -3.6, 3.6, 5.0):
        upright(k, trim, F, s, 8.4, 16.0, 0.9, 0, 0.3)
    k.poly(wash, F(-5.9, 17.6, 0.2), F(5.9, 17.6, 0.2), F(0, 20.4, 0.2))
    for e in (-1, 1):
        k.pipe(trim, [F(e * 6.4, 17.6, 0.5), F(0, 20.8, 0.5)], 0.42, 4)
        k.poly(tile, F(e * 6.5, 17.6, 0.9), F(0, 20.9, 0.9), F(0, 20.9, -8), F(e * 6.5, 17.6, -8))
    # The drum, oval; its flat roof, the dome and lantern over the middle.
    oval = (1.0, 16.2 / 20.4)
    k.turned(wash, [(20.4, y) for y in (12, 16, 20, 24, 27.6)], 40, scale=oval, angle=40)
    for y, t, d in ((19.6, 0.4, 0.25), (26.6, 0.5, 0.3), (27.4, 0.7, 0.8)):
        k.turned(trim, [(20.4, y), (20.4 + d, y), (20.4 + d, y + t), (20.4, y + t)], 40, scale=oval, angle=20)
    k.turned(tile, [(21.2, 28.0), (9.4, 30.8)], 40, scale=(1, 0.86), angle=30)
    for i in range(12):
        t = TAU * i / 12
        x, z = 20.4 * math.cos(t), 16.2 * math.sin(t)
        nx, nz = math.cos(t) / 20.4, math.sin(t) / 16.2
        l = math.hypot(nx, nz)
        Q = facing(x, z, nx / l, nz / l)
        bowed(k, dark, trim, Q, 0, 21.4, 25.6, 1.15, 0.35, True, 8)
        t += TAU / 24
        x, z = 20.4 * math.cos(t), 16.2 * math.sin(t)
        nx, nz = math.cos(t) / 20.4, math.sin(t) / 16.2
        l = math.hypot(nx, nz)
        upright(k, trim, facing(x, z, nx / l, nz / l), 0, 17, 27.0, 1.2, -0.3, 0.2)
    k.turned(wash, [(8.4, 30.2), (8.4, 34.6)], 24, angle=40)
    k.turned(trim, [(8.4, 34.2), (9.2, 34.3), (9.2, 34.9), (8.3, 35.1)], 24, angle=20)
    k.turned(lead, [(8.5, 35.0)] + [(8.5 * math.cos(t), 35.0 + 6.6 * math.sin(t)) for t in (0.3, 0.6, 0.9, 1.15, 1.38)], 24, angle=50)
    for i in range(8):
        t = TAU * (i + 0.5) / 8
        Q = facing(8.4 * math.cos(t), 8.4 * math.sin(t), math.cos(t), math.sin(t))
        bowed(k, dark, trim, Q, 0, 31.0, 33.6, 0.75, 0.25, False, 6)
    k.turned(trim, [(1.7, 41.2), (1.7, 41.8), (1.25, 41.9), (1.25, 44.6), (1.7, 44.7), (1.7, 45.0)], 8, angle=30)
    k.turned(lead, [(1.6, 45.0), (1.2, 45.9), (0.35, 46.7), (0.12, 48.2)], 8, angle=50)
    for i in range(8):
        t = TAU * (i + 0.5) / 8
        Q = facing(1.2 * math.cos(t), 1.2 * math.sin(t), math.cos(t), math.sin(t))
        k.poly(dark, Q(-0.24, 42.1, 0), Q(0.24, 42.1, 0), Q(0.24, 44.2, 0), Q(-0.24, 44.2, 0))
    # The arms, and a pavilion at the end of each: open arches over a plain foot, a gable to each side.
    for e in (-1, 1):
        path = [(17.0, e * 17.6), (21.6, e * 20.4), (27.6, e * 22.6)]
        for a, b in zip(path, path[1:]):
            l = math.dist(a, b)
            ux, uz = (b[0] - a[0]) / l, (b[1] - a[1]) / l
            for w, out in ((-1.9, -1), (1.9, 1)):
                Q = facing((a[0] + b[0]) / 2 - uz * w, (a[1] + b[1]) / 2 + ux * w, -uz * out, ux * out)
                wall(k, wash, Q, -l / 2, l / 2, 0, 7.4, 0, 4)
                k.arch(wash, Q, -l / 2, l / 2, 7.4, 13.2, 0, 1.5, 10.6, 8.2, 0.6, 8, (0.28, 0.12), None, True)
                for y, t, d in ((7.2, 0.5, 0.35), (12.9, 0.6, 0.45)):
                    ledge(k, trim, Q, -l / 2 - 0.2, l / 2 + 0.2, y, t, 0, d)
            L = lambda t, w, y, a=a, b=b, ux=ux, uz=uz: (mix(a[0], b[0], t) - uz * w, y, mix(a[1], b[1], t) + ux * w)  # noqa: E731
            for w in (-2.3, 2.3):
                k.poly(tile, L(0, w, 13.4), L(1, w, 13.4), L(1, 0, 14.6), L(0, 0, 14.6))
            k.poly(p["way"], L(0, -1.9, 8.1), L(1, -1.9, 8.1), L(1, 1.9, 8.1), L(0, 1.9, 8.1))
        c, h = (32.4, e * 24.6), 4.7
        for name, Q, q in onto(c[0] - h, c[0] + h, c[1] - h, c[1] + h):
            wall(k, wash, Q, -q, q, 0, 7.6, 0.25, 4)
            k.arch(wash, Q, -q, q, 7.6, 17.2, 0, 2.35, 12.6, 8.6, 1.3, 12, (0.4, 0.16), None, True)
            for s in (-3.9, 3.9):
                upright(k, trim, Q, s, 8.0, 16.4, 1.1, 0, 0.3)
            for y, t, d in ((0, 0.9, 0.5), (7.2, 0.8, 0.75), (16.2, 0.9, 0.35), (17.1, 0.6, 1.0)):
                ledge(k, trim, Q, -q - 0.3, q + 0.3, y, t, 0, d)
            k.poly(wash, Q(-q - 0.2, 17.6, 0.3), Q(q + 0.2, 17.6, 0.3), Q(0, 20.0, 0.3))
            for u in (-1, 1):
                k.pipe(trim, [Q(u * (q + 0.9), 17.7, 0.6), Q(0, 20.5, 0.6)], 0.38, 4)
                k.poly(tile, Q(u * (q + 1), 17.8, 1.0), Q(0, 20.6, 1.0), Q(0, 20.6, -q))
            k.ball(trim, 0.42, Q(0, 21.4, 0.4), segs=7, rings=5)
            k.poly(dark, *[Q(0.7 * math.cos(TAU * i / 10), 4.2 + 0.5 * math.sin(TAU * i / 10), 0.32) for i in range(10)])
        k.poly(p["way"], (c[0] - h, 8.6, c[1] - h), (c[0] + h, 8.6, c[1] - h), (c[0] + h, 8.6, c[1] + h), (c[0] - h, 8.6, c[1] + h))
        k.poly(trim, (c[0] - h, 17.0, c[1] - h), (c[0] + h, 17.0, c[1] - h), (c[0] + h, 17.0, c[1] + h), (c[0] - h, 17.0, c[1] + h))
    # Behind: the plain body of the church and its convent, the bell tower.
    for x0, x1, z0, z1, y in ((-24, 2, -23, 19.4, 14.0), (-33, -24, -9, 9, 18.0)):
        for name, Q, q in onto(x0, x1, z0, z1):
            wall(k, wash, Q, -q, q, 0, y, 0, 5)
            ledge(k, trim, Q, -q - 0.2, q + 0.2, y - 0.5, 0.6, 0, 0.4)
            for s in spread(-q, q, 4.6):
                for v in (3.0, 8.4):
                    k.box(dark, (1.1, 1.9, 0.1), (s, v, 0.05), Q)
        slated(k, tile, x0 - 0.5, x1 + 0.5, z0 - 0.5, z1 + 0.5, y, y + 3.4, 5, "z" if z1 - z0 > x1 - x0 else "x")
    c = (-33.6, -13.4)
    for name, Q, q in onto(c[0] - 2.5, c[0] + 2.5, c[1] - 2.5, c[1] + 2.5):
        wall(k, wash, Q, -q, q, 0, 31, 0, 4)
        bowed(k, dark, trim, Q, 0, 25.6, 29.4, 0.9, 0.25, False, 6)
        for y in (16, 24, 30.6):
            ledge(k, trim, Q, -q - 0.1, q + 0.1, y, 0.5, 0, 0.35)
    k.turned(lead, [(3.8, 31.0), (0.05, 39.0)], 4, (c[0], 0, c[1]), turn=math.pi / 4, angle=20)
    return k.node("san-luca", 6.0, 0.45, 12, broad=True)


BUILD = {"due-torri": due_torri, "san-petronio": san_petronio, "palazzo-accursio": palazzo_accursio, "palazzo-re-enzo": palazzo_re_enzo, "san-luca": san_luca}

if __name__ == "__main__":
    import lib
    out, names = sys.argv[1], sys.argv[2:] or list(BUILD)
    for name in names:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])

"""Bruges' Markt and Burg for City Drive, as europe.py: the belfry over its halls, the provincial court, the town hall and its neighbours.
  python europe_flanders.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_castles import battled, placed  # noqa: E402
from europe_halls import clockface, pane  # noqa: E402
from europe_neva import onto, spread  # noqa: E402
from europe_north import dormer, fence, tall_window  # noqa: E402
from europe_west import block, bowed, off  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import ledge, slated, spike, upright  # noqa: E402
from mason import TAU, Kit, around, mix  # noqa: E402
from paris import disc, facing  # noqa: E402


def wall(k, m, F, s0, s1, y0, y1, d=0.0, step=4.0):
    """A plain wall, cut into squares so that its shading is its own and not its corners'."""
    n, r = max(1, round((s1 - s0) / step)), max(1, round((y1 - y0) / step))
    k.grid(m, [[F(mix(s0, s1, i / n), mix(y0, y1, j / r), d) for i in range(n + 1)] for j in range(r + 1)], angle=20)


def cube(k, m, x0, x1, z0, z1, y0, y1, step=4.0, lid=True):
    """A block of such walls, and its top."""
    for _, F, half in onto(x0, x1, z0, z1):
        wall(k, m, F, -half, half, y0, y1, 0, step)
    if lid:
        k.poly(m, (x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1))


def ogive(F, s, y0, y1, half, d, n=4, sharp=1.35):
    """A pointed opening's outline from its left foot over its head to its right foot."""
    r = 2 * half * sharp / 1.35
    rise = math.sqrt(max(0.01, r * r - (r - half) ** 2))
    spring = y1 - rise
    a1 = math.asin(min(1, rise / r))
    left = [(s + r - half - r * math.cos(a1 * i / n), spring + r * math.sin(a1 * i / n)) for i in range(n + 1)]
    return [F(s - half, y0, d)] + [F(q, y, d) for q, y in left] + [F(2 * s - q, y, d) for q, y in left[-2::-1]] + [F(s + half, y0, d)]


def lancet(k, trim, dark, F, s, y0, y1, half, d=0.06, w=0.2, bars=1, cross=(), deep=0.0, m=None):
    """A pointed window: the glass, a moulding round it, its bars and the two small arches in its head."""
    k.poly(dark, *ogive(F, s, y0, y1, half, d))
    rim, out = ogive(F, s, y0, y1, half, d + 0.12), ogive(F, s, y0, y1 + w * 1.4, half + w, d + 0.12)
    k.grid(trim, [rim, out], angle=30)
    m = m or trim
    spring = y1 - half * 1.6
    for i in range(1, bars + 1):
        q = s - half + 2 * half * i / (bars + 1)
        k.poly(m, F(q - 0.07, y0, d + 0.06), F(q + 0.07, y0, d + 0.06), F(q + 0.07, spring + half * 0.6, d + 0.06), F(q - 0.07, spring + half * 0.6, d + 0.06))
    for y in cross:
        k.poly(m, F(s - half, y - 0.08, d + 0.06), F(s + half, y - 0.08, d + 0.06), F(s + half, y + 0.08, d + 0.06), F(s - half, y + 0.08, d + 0.06))
    if bars:
        part = 2 * half / (bars + 1)
        for i in range(bars + 1):
            c = s - half + part * (i + 0.5)
            k.grid(m, [[F(c - part / 2, spring, d + 0.07), F(c, spring + part * 0.7, d + 0.07), F(c + part / 2, spring, d + 0.07)], [F(c - part / 2, spring + 0.18, d + 0.07), F(c, spring + part * 0.7 + 0.2, d + 0.07), F(c + part / 2, spring + 0.18, d + 0.07)]], angle=20)


def crocket(k, m, x, y, z, r, tall, knobs=4, sides=4, turn=math.pi / 4):
    """A Gothic pinnacle: a square shaft, little gables, and a spike with leaves up its edges."""
    k.turned(m, [(r, y), (r, y + tall * 0.34), (r * 1.35, y + tall * 0.36), (r * 1.25, y + tall * 0.42), (r * 0.82, y + tall * 0.44), (0.05, y + tall * 0.95), (0.16, y + tall * 0.96), (0.02, y + tall)], sides, (x, 0, z), turn=turn, angle=20)
    for i in range(knobs):
        t = 0.5 + 0.4 * i / knobs
        q = r * 0.82 * (1 - (t - 0.44) / 0.51) + 0.1 * r
        k.turned(m, [(q * 0.9, y + tall * t), (q * 1.5 + 0.05, y + tall * (t + 0.015)), (q * 0.8, y + tall * (t + 0.03))], sides, (x, 0, z), turn=turn, angle=20)


def gallery(k, m, dark, F, half, y, high, step, d=0.0, w=0.24):
    """An open arcade over a wall: its shade, its little columns and round heads, a rail on top."""
    n = max(1, round(2 * half / step))
    gap = 2 * half / n
    k.poly(dark, F(-half, y, d - 0.5), F(half, y, d - 0.5), F(half, y + high, d - 0.5), F(-half, y + high, d - 0.5))
    for i in range(n):
        s = -half + gap * (i + 0.5)
        r = gap / 2 - w / 2
        spring = y + high - r - w
        head = [(s - r, y), (s - r, spring)] + [(s - r * math.cos(math.pi * j / 5), spring + r * math.sin(math.pi * j / 5)) for j in range(1, 5)] + [(s + r, spring), (s + r, y)]
        outer = [(s - gap / 2, y), (s - gap / 2, spring), (s - gap / 2, y + high), (s - gap / 6, y + high), (s + gap / 6, y + high), (s + gap / 2, y + high), (s + gap / 2, spring), (s + gap / 2, y)]
        k.grid(m, [[F(a, b, d) for a, b in outer], [F(a, b, d) for a, b in head], [F(a, b, d - 0.45) for a, b in head]], angle=30)


def corbels(k, m, F, half, y, d, step=1.5, drop=1.2, w=0.4):
    """What a jutting parapet stands on: a row of brackets."""
    n = max(1, round(2 * half / step))
    for i in range(n + 1):
        s = mix(-half, half, i / n)
        k.add(m, [F(s - w / 2, y - drop, 0), F(s + w / 2, y - drop, 0), F(s + w / 2, y, d), F(s - w / 2, y, d), F(s - w / 2, y, 0), F(s + w / 2, y, 0)], [(0, 1, 2, 3), (0, 3, 4), (1, 5, 2)], 20)


# ------------------------------------------------------------------------ the belfry over its halls
def bruges_belfry():
    # x to the Markt (north-west), z to the north-east. The tower stands in the middle of the front range.
    k = Kit()
    brick, dun, pale = mat("bb_brick", 0xA48863, 0.95), mat("bb_dun", 0x957A59, 0.95), mat("bb_pale", 0xC6B99C, 0.93)
    trim, dark, slate = mat("bb_trim", 0xD0C5AC, 0.92), mat("bb_dark", 0x2A2D30, 0.4, 0.2), mat("bb_slate", 0x51565C, 0.8, 0.08)
    gold, black, door = mat("bb_gold", 0xE1B544, 0.35, 0.5), mat("bb_face", 0x20262B, 0.6), mat("bb_door", 0xB9552F, 0.8)
    wood = mat("bb_wood", 0x4B3A2C, 0.9)
    X0, X1, Z = -43, 42, 21.5
    COURT = (-30, 27, -9.5, 9.5)

    # --- the halls: four ranges round a court, 14 m to their battlements on the front
    E = 13.6
    F = facing(X1, 0, 1, 0)
    # the front: a pointed gateway through the middle, blind arches, tall windows, small square ones
    gate = 2.5
    for a, b in ((-Z, -gate), (gate, Z)):
        wall(k, brick, F, a, b, 0, E, 0, 3.4)
    over = ogive(F, 0, 0, 6.4, gate, 0)
    inner = ogive(facing(X1 - 14, 0, 1, 0), 0, 0, 6.4, gate, 0)
    k.grid(brick, [[F(-gate, 0, 0)] + [F(p, E, 0) for p in [mix(-gate, gate, i / (len(over) - 3)) for i in range(len(over) - 2)]] + [F(gate, 0, 0)], over], angle=20)
    k.grid(dun, [over, inner], angle=30)
    k.grid(trim, [ogive(F, 0, 0, 6.4, gate, 0.1), ogive(F, 0, 0, 7.0, gate + 0.5, 0.1)], angle=30)
    for e in (-1, 1):
        for s in (6.0, 10.0, 14.0, 18.0):
            q = e * s
            lancet(k, trim, dark, F, q, 0.3, 4.4, 1.35, 0.05, 0.3, 1)
            lancet(k, trim, dark, F, q, 5.7, 9.4, 0.98, 0.05, 0.26, 1, (7.2,))
            pane(k, trim, dark, F, q, 10.4, 0.8, 1.5, 0.2)
        k.box(trim, (Z - gate, 0.24, 0.3), (e * (Z + gate) / 2, 5.0, 0.12), F)
        k.box(trim, (Z - 4, 0.22, 0.26), (e * (Z + 4) / 2, 10.0, 0.1), F)
    # the Virgin in her niche, and the balcony the laws were read from
    k.box(trim, (1.9, 5.2, 0.5), (0, 7.2, 0.2), F)
    k.poly(dark, *ogive(F, 0, 7.8, 11.6, 0.6, 0.48))
    k.turned(gold, [(0.42, 8.0), (0.5, 9.2), (0.26, 10.1), (0.3, 10.6), (0.05, 11.0)], 7, (F(0, 0, 0.62)[0], 0, F(0, 0, 0.62)[2]), angle=50)
    # battlements on brackets, a square turret at each corner with its flagpole
    corbels(k, trim, F, Z - 2, E, 0.7, 1.5, 1.2)
    battled(k, brick, F, Z, E, 1.2, 1.3, 0.9, 0.7, 0.75)
    for e in (-1, 1):
        cube(k, brick, X1 - 2.2, X1 + 0.7, e * (Z - 1.4) - 1.5, e * (Z - 1.4) + 1.5, E - 1, E + 5.0, 3)
        for _, G, h in onto(X1 - 2.3, X1 + 0.8, e * (Z - 1.4) - 1.6, e * (Z - 1.4) + 1.6):
            battled(k, trim, G, h, E + 4.6, 0.8, 0.8, 0.6, 0.4)
        k.pipe(wood, [(X1 - 0.8, E + 5, e * (Z - 1.4)), (X1 - 0.8, E + 13, e * (Z - 1.4))], 0.09, 5)
    # the other walls: windows in two rows, a door or two
    for ax, az, half, far in ((0, 1, (X1 - X0) / 2, Z), (0, -1, (X1 - X0) / 2, Z), (-1, 0, Z, -X0)):
        G = facing((X0 + X1) / 2 if az else -far, az * Z, ax, az)
        wall(k, brick, G, -half, half, 0, 11.6, 0, 4)
        for s in spread(-half + 2, half - 2, 5.2):
            lancet(k, trim, dark, G, s, 0.4 if round(s) % 3 else 1.4, 4.6, 1.1, 0.05, 0.24, 1)
            pane(k, trim, dark, G, s, 7.0, 0.9, 2.4, 0.2)
        k.box(trim, (2 * half, 0.3, 0.4), (0, 5.8, 0.1), G)
        k.box(wood, (2 * half, 0.4, 0.8), (0, 11.4, 0.3), G)
    # the court's walls, with the gallery and the stairs under the tower
    c0, c1, d0, d1 = COURT
    for ax, az, half in ((0, 1, (c1 - c0) / 2), (0, -1, (c1 - c0) / 2), (1, 0, d1), (-1, 0, d1)):
        G = facing((c0 + c1) / 2 if az else (c0 if ax > 0 else c1), 0 if ax else (d0 if az > 0 else d1), ax, az)
        if ax == -1:        # (its middle is the gateway)
            for a, b in ((-half, -gate), (gate, half)):
                wall(k, dun, G, a, b, 0, 11.6, 0, 4)
            wall(k, dun, G, -gate, gate, 6.4, 11.6, 0, 4)
            for s in spread(-half, half, 3.1):
                bowed(k, dark, trim, G, s, 6.9, 10.0, 1.15, 0.24, False, 6)
        else:
            wall(k, dun, G, -half, half, 0, 11.6, 0, 4)
            for s in spread(-half + 2, half - 2, 6.4):
                lancet(k, trim, dark, G, s, 0.2, 4.4, 1.3, 0.05, 0.24, 0)
                pane(k, trim, dark, G, s, 6.6, 0.8, 2.2, 0.2)
        k.box(wood, (2 * half, 0.4, 0.8), (0, 11.4, 0.3), G)
    # roofs: hipped slates over each range
    R = 22.0
    out = [(X0 - 0.5, -Z - 0.5), (X1 - 1.4, -Z - 0.5), (X1 - 1.4, Z + 0.5), (X0 - 0.5, Z + 0.5)]
    mid = [((X0 + c0) / 2, (-Z + d0) / 2), ((X1 - 1.4 + c1) / 2, (-Z + d0) / 2 + 1.5), ((X1 - 1.4 + c1) / 2, (Z + d1) / 2 - 1.5), ((X0 + c0) / 2, (Z + d1) / 2)]
    ins = [(c0 + 0.5, d0 + 0.5), (c1 - 0.5, d0 + 0.5), (c1 - 0.5, d1 - 0.5), (c0 + 0.5, d1 - 0.5)]
    for i in range(4):
        j = (i + 1) % 4
        y = 11.7
        rise = R if i == 1 else 18.4
        a, b = (mid[i][0], (R if i in (1, 2) else 18.4), mid[i][1]), (mid[j][0], (R if j in (1, 2) else 18.4), mid[j][1])
        for ring in (out, ins):
            p, q = (ring[i][0], y, ring[i][1]), (ring[j][0], y, ring[j][1])
            k.grid(slate, [[tuple(mix(p[c], q[c], t / 8) for c in range(3)) for t in range(9)], [tuple(mix(a[c], b[c], t / 8) for c in range(3)) for t in range(9)]], angle=15)
    for x, z in ((mid[1][0], mid[1][1]), (mid[2][0], mid[2][1])):
        k.turned(slate, [(0.2, R - 0.2), (0.26, R + 0.8), (0.1, R + 1.2), (0.2, R + 1.8), (0.02, R + 2.8)], 6, (x, 0, z))
    for z in (-15.5, 15.5):
        for x in (-22, -4, 14):
            k.box(brick, (1.4, 3.4, 1.0), (x, 17.0, z))

    # --- the tower: two square stages and an eight-sided one
    cx, h1 = 34.0, 6.9
    # the first stage, to its machicolated gallery
    cube(k, brick, cx - h1, cx + h1, -h1, h1, 8, 31, 3.4)
    for (nm, G, h) in onto(cx - h1, cx + h1, -h1, h1):
        k.poly(dark, *ogive(G, 0, 16.0, 19.4, 1.2, 0.06))
        k.grid(trim, [ogive(G, 0, 16.0, 19.4, 1.2, 0.2), ogive(G, 0, 15.6, 20.1, 1.7, 0.2)], angle=30)
        for s in (-4.2, 4.2):
            lancet(k, trim, dark, G, s, 17.0, 20.4, 0.7, 0.05, 0.22, 0)
        bowed(k, door, trim, G, 0, 22.6, 26.2, 1.0, 0.26, False)
        for y in (15.0, 21.4):
            k.box(trim, (2 * h, 0.26, 0.3), (0, y, 0.1), G)
        for s in (-5.4, 5.4):       # (its iron ties)
            for y in (19.6, 25.2):
                k.box(black, (0.12, 2.0, 0.12), (s, y, 0.08), G)
        corbels(k, trim, G, h - 0.4, 31.0, 1.1, 1.45, 1.6, 0.5)
        H2 = off(G, 1.1)
        k.box(brick, (2 * h + 2.2, 0.8, 1.2), (0, 30.9, 0.5), G)
        gallery(k, brick, dark, H2, h + 0.2, 31.7, 3.4, 1.75, 0, 0.42)
        battled(k, brick, H2, h + 1.0, 35.1, 1.0, 1.2, 1.0, 0.5)
    top1 = 35.6
    k.poly(slate, *[(cx + a * (h1 + 0.8), top1 - 0.2, b * (h1 + 0.8)) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    for a in (-1, 1):
        for b in (-1, 1):       # (a round turret on every corner)
            x, z = cx + a * (h1 + 0.5), b * (h1 + 0.5)
            k.turned(brick, [(0.3, 28.6), (1.5, 31.2), (1.5, 38.4), (1.8, 38.8), (1.8, 39.4), (0.1, 39.4)], 8, (x, 0, z), angle=30)
            for i in range(8):
                t = TAU * i / 8
                k.box(trim, (0.55, 0.8, 0.55), (x + math.cos(t) * 1.45, 39.4, z + math.sin(t) * 1.45))
            k.pipe(wood, [(x, 39, z), (x, 45, z)], 0.07, 4)
            for t in range(4):
                g = math.pi / 4 + t * TAU / 4
                G = facing(x + math.cos(g) * 1.4, z + math.sin(g) * 1.4, math.cos(g), math.sin(g))
                k.poly(dark, *ogive(G, 0, 33.4, 36.6, 0.3, 0.14))
    # the second stage: blind arches, pairs of tall belfry windows, a pierced parapet
    h2 = 5.7
    cube(k, brick, cx - h2, cx + h2, -h2, h2, 35, 53, 3.0)
    for (nm, G, h) in onto(cx - h2, cx + h2, -h2, h2):
        for s in (-3.9, -1.3, 1.3, 3.9):
            k.grid(trim, [ogive(G, s, 36.4, 41.4, 0.95, 0.08), ogive(G, s, 36.4, 41.7, 1.2, 0.08)], angle=30)
        for s in (-1.45, 1.45):
            lancet(k, trim, dark, G, s, 44.4, 51.0, 1.05, 0.06, 0.3, 1, (47.4,))
        for y in (42.6, 52.6):
            k.box(trim, (2 * h + 0.5, 0.36, 0.5), (0, y, 0.12), G)
        if nm in "NESW" and G(0, 0, 1)[0] - G(0, 0, 0)[0] > 0.5:        # (the Virgin's gilt round, over the square)
            clockface(k, pale, trim, gold, G, 38.9 + 1.2, 1.3, 0.16)
            k.poly(gold, *disc(G, 0.9, 0.3, 0, 40.1, 12))
        gallery(k, trim, dark, off(G, 0.35), h + 0.2, 53.0, 2.3, 1.25, 0, 0.26)
        k.box(trim, (2 * h + 1.0, 0.36, 0.9), (0, 55.3, 0.1), G)
    k.poly(slate, *[(cx + a * h2, 53.1, b * h2) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    for a in (-1, 1):
        for b in (-1, 1):
            x, z = cx + a * (h2 + 0.1), b * (h2 + 0.1)
            k.turned(brick, [(0.2, 47.0), (1.15, 49.4), (1.15, 57.6), (1.35, 58.0)], 8, (x, 0, z), angle=30)
            crocket(k, trim, x, 57.8, z, 1.0, 10.6, 5, 8, 0)
            for i in range(8):
                g = TAU * i / 8
                k.turned(trim, [(0.16, 57.6), (0.18, 58.8), (0.02, 60.4)], 4, (x + math.cos(g) * 1.12, 0, z + math.sin(g) * 1.12), angle=20)
            # its flying arch to the octagon
            q = (cx + a * 3.6, b * 3.6)
            k.grid(trim, [[(mix(x, q[0], t), 58.0 + 3.4 * t + d - 1.0 * math.sin(math.pi * t) * (0 if d else 1), mix(z, q[1], t)) for t in (0, 0.25, 0.5, 0.75, 1)] for d in (0.0, 0.9)], angle=30)
    # the lantern: eight sides, clocks on four, tall round-headed openings, a stone crown
    r = 5.5
    ring = [math.pi / 8 + TAU * i / 8 for i in range(8)]
    k.turned(pale, [(r, 53), (r, 57), (r, 61), (r, 65), (r, 69), (r, 72.6), (r + 0.35, 73.0), (r + 0.35, 77.8), (r + 0.7, 78.2), (r + 0.7, 78.7), (0.1, 78.7)], 8, (cx, 0, 0), a0=0, turn=math.pi / 8, angle=20)
    ap = math.cos(math.pi / 8)
    side = 2 * r * math.sin(math.pi / 8)
    for i in range(8):
        g = TAU * i / 8
        G = facing(cx + math.cos(g) * r * ap, math.sin(g) * r * ap, math.cos(g), math.sin(g))
        bowed(k, dark, trim, G, 0, 66.6, 74.2, 1.15, 0.32, False, 8)
        for y in (68.0, 69.6):
            k.box(wood, (2.2, 0.24, 0.1), (0, y, 0.1), G)
        k.turned(wood, [(0.75, 70.0), (0.62, 70.7), (0.42, 71.4), (0.1, 71.7)], 7, G(0, 0, 0.1)[:1] + (0,) + G(0, 0, 0.1)[2:], angle=50)
        for s in (-0.55, 0.55):
            lancet(k, trim, dark, G, s, 62.2 if i % 2 else 63.4, 66.0, 0.42, 0.05, 0.16, 0, (64.2,))
        if i % 2 == 0:
            clockface(k, black, gold, gold, G, 60.6, 1.75, 0.16)
            for j in range(12):
                t = TAU * j / 12
                k.pipe(gold, [G(math.sin(t) * 1.3, 60.6 + math.cos(t) * 1.3, 0.24), G(math.sin(t) * 1.62, 60.6 + math.cos(t) * 1.62, 0.24)], 0.07, 3)
        k.box(black, (0.14, 2.2, 0.12), (0, 55.4, 0.08), G)
        k.box(black, (0.12, 1.4, 0.12), (0, 75.6, 0.44), G)
        rr = (r + 0.7) * ap
        T = facing(cx + math.cos(g) * rr, math.sin(g) * rr, math.cos(g), math.sin(g))
        gallery(k, trim, dark, T, side / 2 + 0.15, 78.7, 1.4, 0.75, 0, 0.18)
        for j in range(5):
            s = mix(-side / 2, side / 2, (j + 0.5) / 5)
            k.turned(trim, [(0.13, 80.1), (0.2, 80.4), (0.02, 81.1)], 4, (T(s, 0, -0.2)[0], 0, T(s, 0, -0.2)[2]), angle=20)
    for a in ring:
        x, z = cx + math.cos(a) * r, math.sin(a) * r
        k.turned(trim, [(0.34, 53), (0.34, 73), (0.44, 73.2), (0.44, 78.4)], 5, (x, 0, z), angle=40)
        crocket(k, trim, cx + math.cos(a) * (r + 0.55), 78.4, math.sin(a) * (r + 0.55), 0.42, 5.4, 4)
    k.pipe(wood, [(cx, 78, 0), (cx, 86, 0)], 0.1, 5)
    return k.node("bruges-belfry", 7.0, 0.45, 12, broad=True)


# ------------------------------------------------------------------------ the provincial court on the Markt, the Historium beside it
def bruges_court():
    # x to the Markt (west-south-west), z to the north. The court z -6..22, a lower wing south of it; the Historium z 22..50, its tower at its south corner.
    k = Kit()
    pale, trim, grey = mat("bc_stone", 0xD3C6A8, 0.92), mat("bc_trim", 0xE0D6BD, 0.9), mat("bc_grey", 0x9A927F, 0.94)
    dark, slate, red = mat("bc_dark", 0x2B3033, 0.35, 0.2), mat("bc_slate", 0x4A5159, 0.75, 0.1), mat("bc_red", 0x7E3328, 0.8)
    brick, gold, iron = mat("bc_brick", 0x93604A, 0.95), mat("bc_gold", 0xDDB24A, 0.35, 0.5), mat("bc_iron", 0x4B5648, 0.7)
    X = 20.0
    # --- the court: two tall storeys of traceried windows, a stepped, pinnacled skyline, a balcony across its middle
    E = 15.0
    cube(k, pale, -20, X, -6, 22, 0, E, 3.4, False)
    F = facing(X, 8, 1, 0)
    spots = [-12.2, -8.8, -5.4, -1.8, 1.8, 5.4, 8.8, 12.2]
    for i, s in enumerate(spots):
        mid = abs(s) < 6
        lancet(k, trim, dark, F, s, 0.4 if mid else 1.4, 6.0, 1.2, 0.05, 0.3, 1, (3.6,))
        lancet(k, trim, dark, F, s, 8.0, 13.6, 1.15, 0.05, 0.3, 1, (10.4,))
    for s in [-14, -10.5, -7.1, -3.6, 0, 3.6, 7.1, 10.5, 14]:
        upright(k, pale, F, s, 0, E, 0.7, 0, 0.55)
        k.box(trim, (0.9, 0.4, 0.8), (s, 6.9, 0.3), F)
        p = F(s, 0, 0.3)
        # (a saint under a canopy on each)
        k.turned(trim, [(0.24, 8.4), (0.3, 9.4), (0.16, 10.2), (0.18, 10.6), (0.02, 10.9)], 6, (F(s, 0, 0.7)[0], 0, F(s, 0, 0.7)[2]), angle=50)
        k.turned(trim, [(0.34, 11.2), (0.3, 11.8), (0.03, 13.2)], 4, (F(s, 0, 0.6)[0], 0, F(s, 0, 0.6)[2]), angle=20)
        crocket(k, trim, p[0], E - 0.4, p[2], 0.42, 6.4 if abs(s) in (3.6, 14) else 4.4, 4)
    ledge(k, trim, F, -14, 14, 6.8, 0.4, 0, 0.35)
    ledge(k, trim, F, -14, 14, E - 0.5, 0.6, 0, 0.6)
    fence(k, trim, F, -14, 14, E, 1.3, 0.35, 0.8)
    k.box(trim, (11.6, 0.5, 2.4), (0, 6.8, 1.0), F)
    fence(k, trim, off(F, 2.0), -5.8, 5.8, 7.3, 1.1, 0, 0.6)
    for s in (-5.4, -1.8, 1.8, 5.4):
        k.column(trim, F, s, 1.7, 0, 6.8, 0.34, 7)
    # gables: the middle one great and stepped, two lesser
    for s, half, high, d in ((0, 5.4, 9.6, 0.0), (-10.6, 3.1, 5.8, 0.0), (10.6, 3.1, 5.8, 0.0)):
        n = 6
        ring = []
        for i in range(n):
            a, y = half * (1 - i / n), E + 1.0 + high * i / n
            ring += [(a, y), (a, y + high / n)]
        full = [(-half, E - 0.3)] + [(-a, y) for a, y in ring] + [(a, y) for a, y in ring[::-1]] + [(half, E - 0.3)]
        k.poly(pale, *[F(s + a, y, d + 0.12) for a, y in full])
        k.poly(pale, *[F(s + a, y, d - 0.5) for a, y in full])
        k.grid(trim, [[F(s + a, y, d + 0.16) for a, y in full], [F(s + a, y, d - 0.5) for a, y in full]], angle=20)
        for q in ((-1.5, 0, 1.5) if half > 4 else (-0.9, 0.9)):
            lancet(k, trim, dark, F, s + q, E + 1.6, E + (6.0 if q == 0 else 5.2) * (1 if half > 4 else 0.7), 0.62, d + 0.14, 0.18, 0, (E + 3.2,))
        for i in range(0, n, 2):
            for e in (-1, 1):
                a, y = half * (1 - i / n) - 0.25, E + 1.0 + high * (i + 1) / n
                crocket(k, trim, *(F(s + e * a, 0, d - 0.2)[0], y, F(s + e * a, 0, d - 0.2)[2]), 0.2, 2.2, 2)
        crocket(k, trim, F(s, 0, d - 0.2)[0], E + 1.0 + high, F(s, 0, d - 0.2)[2], 0.3, 3.2, 3)
    # the steep roof, its middle a tall pavilion with an iron crest
    slated(k, slate, -20.4, X - 0.4, -6.2, 22.2, E, E + 9.4, 6.0, "z")
    slated(k, slate, 3, X - 0.6, 2.6, 13.4, E + 2, E + 15.0, 4.2, "z")
    for z in spread(6.0, 10.0, 0.8):
        k.turned(iron, [(0.06, E + 14.8), (0.12, E + 15.6), (0.02, E + 16.6)], 4, (11.2, 0, z), angle=20)
    for z in (-4, 0.6, 15.4, 20):
        dormer(k, red, slate, dark, facing(X - 1.6, z, 1, 0), 0, E + 2.4, 0, 0.7, 1.8, 3.6)
    for x, z, y in ((4, -5.2, 28), (4, 21.2, 28), (-9, 8, 31), (12, 1.2, 28.6), (12, 14.8, 28.6)):
        k.box(brick, (1.5, y - E, 1.1), (x, E, z))
        k.box(trim, (1.8, 0.4, 1.4), (x, y, z))
        for e in (-0.4, 0.4):
            k.turned(brick, [(0.22, y), (0.26, y + 1.0), (0.2, y + 1.1)], 6, (x + e, 0, z))
    for z, az in ((22, 1), (-6, -1)):
        G = facing(0, z, 0, az)
        for s in spread(-18, 18, 4.4):
            pane(k, trim, dark, G, s, 8.4, 0.9, 3.4)
            pane(k, trim, dark, G, s, 1.6, 0.9, 3.4)
    # its south wing
    cube(k, pale, -4, 8.5, -21, -6, 0, 11.5, 3.4, False)
    slated(k, slate, -4.3, 8.8, -21.3, -5.8, 11.5, 17.0, 0, "z")
    G = facing(8.5, -13.5, 1, 0)
    for s in spread(-7.2, 7.2, 2.9):
        lancet(k, trim, dark, G, s, 1.2, 5.0, 0.9, 0.05, 0.24, 1, (3.2,))
        pane(k, trim, dark, G, s, 7.0, 0.85, 2.8)
    k.poly(pale, (-4, 11.5, -21), (8.5, 11.5, -21), (2.2, 17.2, -21))
    ledge(k, trim, G, -7.5, 7.5, 11.2, 0.4, 0, 0.4)

    # --- the Historium: grey stone, an open arcade below and a loggia over it, a slim tower at its corner
    z0, z1, H = 22.2, 50.0, 13.6
    cube(k, grey, -13.6, 19.4, z0, z1, 0, H, 3.4, False)
    F = facing(19.4, (z0 + z1) / 2, 1, 0)
    half = (z1 - z0) / 2
    for i, s in enumerate(spread(-half + 1.2, 3.4, 3.3)):       # (z low is to the viewer's right)
        gx = F(s, 0, 0)
        k.poly(dark, *ogive(F, s, 0, 4.9, 1.3, 0.05))
        k.grid(trim, [ogive(F, s, 0, 4.9, 1.3, 0.2), ogive(F, s, 0, 5.4, 1.62, 0.2)], angle=30)
        for e in (-0.55, 0.55):
            lancet(k, trim, dark, F, s + e * 1.4, 6.6, 10.6, 0.62, 0.05, 0.2, 0)
        pane(k, trim, dark, F, s, 11.3, 1.1, 1.6)
    fence(k, trim, off(F, 0.7), -half, 4.6, 5.8, 1.1, 0, 0.7)
    k.box(grey, (half + 4.6, 0.4, 0.9), ((4.6 - half) / 2, 5.5, 0.4), F)
    for s in spread(5.4, half, 2.5):
        for y, h in ((1.0, 3.6), (6.4, 3.2), (10.6, 2.2)):
            pane(k, trim, dark, F, s, y, 0.85, h)
    ledge(k, trim, F, -half, half, H - 0.4, 0.5, 0, 0.5)
    fence(k, trim, F, -half, half, H, 1.1, 0.3, 0.9)
    slated(k, slate, -13.9, 19.0, z0, z1, H, H + 8.6, 6.5, "z")
    for s in (-9, -4.5, 0):
        dormer(k, grey, slate, dark, off(F, -1.2), s, H + 1.2, 0, 0.9, 2.2, 3.4)
    for s, w, high in ((9.4, 4.5, 8.4),):      # (a stepped gable on its north end)
        n = 6
        full = [(-w, H)] + [p for i in range(n) for p in ((-w * (1 - i / n), H + 0.6 + high * i / n), (-w * (1 - i / n), H + 0.6 + high * (i + 1) / n))]
        full += [(-a, y) for a, y in full[::-1]]
        k.poly(grey, *[F(s + a, y, 0.14) for a, y in full])
        k.grid(trim, [[F(s + a, y, 0.18) for a, y in full], [F(s + a, y, -0.6) for a, y in full]], angle=20)
        for q in (-1.5, 0, 1.5):
            pane(k, trim, dark, F, s + q, H + 1.4, 0.55, 2.4, d=0.12)
        for e in (-1, 1):
            crocket(k, trim, F(s + e * w, 0, 0)[0], H, F(s + e * w, 0, 0)[2], 0.4, 6.0, 3)
    G = facing(3, z1, 0, 1)
    for s in spread(-15, 15, 3.0):
        for y, h in ((1.0, 3.6), (6.4, 3.2), (10.6, 2.2)):
            pane(k, trim, dark, G, s, y, 0.85, h)
    # (the tower: square, then eight-sided with a gallery, a slate point)
    tx, tz = 18.4, 39.0
    cube(k, grey, tx - 2.3, tx + 2.3, tz - 2.3, tz + 2.3, 0, 24, 2.4)
    for _, T, h in onto(tx - 2.3, tx + 2.3, tz - 2.3, tz + 2.3):
        for y in (6.4, 11.0, 15.6, 20.0):
            lancet(k, trim, dark, T, 0, y, y + 2.8, 0.55, 0.05, 0.2, 0)
        ledge(k, trim, T, -h, h, 14.4, 0.3, 0, 0.3)
        corbels(k, trim, T, h, 24, 0.6, 1.1, 0.9, 0.3)
        fence(k, trim, off(T, 0.6), -h - 0.6, h + 0.6, 24, 1.2, 0, 0.6)
    k.turned(grey, [(2.1, 24), (2.1, 33.0), (2.7, 33.8), (2.7, 34.4), (1.9, 34.4), (1.9, 38.6), (2.3, 39.0)], 8, (tx, 0, tz), turn=math.pi / 8, angle=25)
    k.turned(slate, [(2.4, 39.0), (1.5, 41.4), (0.06, 47.0)], 8, (tx, 0, tz), turn=math.pi / 8, angle=25)
    k.turned(gold, [(0.05, 46.8), (0.22, 47.4), (0.05, 48.0), (0.03, 50.0)], 5, (tx, 0, tz))
    for i in range(8):
        a = TAU * i / 8
        T = facing(tx + math.cos(a) * 1.94, tz + math.sin(a) * 1.94, math.cos(a), math.sin(a))
        lancet(k, trim, dark, T, 0, 26.6, 31.6, 0.5, 0.05, 0.16, 0)
        lancet(k, trim, dark, off(T, -0.18), 0, 35.0, 37.8, 0.44, 0.05, 0.14, 0)
        fence(k, trim, off(T, 0.5), -1.0, 1.0, 34.4, 0.9, 0, 0.5)
    return k.node("bruges-court", 7.0, 0.45, 12, broad=True)


# ------------------------------------------------------------------------ the Burg: the town hall, the old civil registry, the Holy Blood
def bruges_town_hall():
    # x to the square (north-west), z to the north-east: the registry on the town hall's left as one looks at it, the basilica on its right.
    k = Kit()
    rnd = random.Random(8)
    stone, trim, tan = mat("bt_stone", 0xC8BB9B, 0.93), mat("bt_trim", 0xD9CFB6, 0.92), mat("bt_tan", 0xB6A685, 0.94)
    white, gold = mat("bt_white", 0xE8DFC8, 0.9), mat("bt_gold", 0xE0B23F, 0.32, 0.55)
    dark, slate, red = mat("bt_dark", 0x292E32, 0.35, 0.2), mat("bt_slate", 0x474E57, 0.72, 0.1), mat("bt_red", 0xB02A2A, 0.75)
    brick, sooty, door = mat("bt_brick", 0x8F6A52, 0.95), mat("bt_sooty", 0x6E685C, 0.94), mat("bt_door", 0x3C3026, 0.85)
    roofs = mat("bt_tile", 0x8E5B45, 0.93)
    flags = [mat(f"bt_flag{i}", c, 0.9) for i, c in enumerate((0x24408E, 0x1E1E1E, 0xE8C83A, 0xC03038))]

    # --- the town hall: z -4..23, 17 m to its battlements, six tall bays, three turrets
    X, a0, a1, E = 24.0, -3.6, 23.4, 16.6
    cube(k, stone, 4, X, a0, a1, 0, E, 3.0, False)
    F = facing(X, (a0 + a1) / 2, 1, 0)
    half = (a1 - a0) / 2
    bay = [(-half + 2.4) + i * (2 * half - 4.8) / 5 for i in range(6)]
    for i, s in enumerate(bay):
        lancet(k, trim, dark, F, s, 7.0, 14.2, 0.95, 0.05, 0.26, 1, (9.2,), m=trim)
        k.poly(red, F(s - 0.95, 7.0, 0.09), F(s + 0.95, 7.0, 0.09), F(s + 0.95, 7.25, 0.09), F(s - 0.95, 7.25, 0.09))
        for q in (-0.55, 0.55):       # (red shutters' frames in their lower half)
            for t in (0.0, 0.7):
                k.poly(red, F(s + q * 0.95 - 0.36 + t, 7.1, 0.1), F(s + q * 0.95 - 0.29 + t, 7.1, 0.1), F(s + q * 0.95 - 0.29 + t, 9.1, 0.1), F(s + q * 0.95 - 0.36 + t, 9.1, 0.1))
        k.pipe(trim, [F(s - 1.3, 12.6, 0.2), F(s - 0.8, 14.2, 0.24), F(s, 15.2, 0.28), F(s + 0.8, 14.2, 0.24), F(s + 1.3, 12.6, 0.2)], 0.13, 3, caps=False)
        k.turned(trim, [(0.1, 15.0), (0.24, 15.5), (0.03, 16.0)], 4, (F(s, 0, 0.3)[0], 0, F(s, 0, 0.3)[2]), angle=20)
        for q in (-0.5, 0.5):       # (the shields of the towns)
            k.poly(gold if (i + (q > 0)) % 2 else red, F(s + q - 0.3, 6.5, 0.12), F(s + q - 0.3, 5.8, 0.12), F(s + q, 5.5, 0.12), F(s + q + 0.3, 5.8, 0.12), F(s + q + 0.3, 6.5, 0.12))
        if i in (1, 4):
            k.poly(door, *ogive(F, s, 0, 3.9, 0.95, 0.06))
            for g in range(3):
                k.grid(trim, [ogive(F, s, 0, 3.9 + g * 0.3, 0.95 + g * 0.2, 0.14 + g * 0.12), ogive(F, s, 0, 4.1 + g * 0.3, 1.1 + g * 0.2, 0.26 + g * 0.12)], angle=30)
            k.turned(trim, [(0.4, 4.6), (0.16, 5.0), (0.2, 5.3), (0.03, 5.7)], 4, (F(s, 0, 0.4)[0], 0, F(s, 0, 0.4)[2]), angle=20)
        else:
            pane(k, trim, dark, F, s, 1.5, 0.82, 3.4, 0.2)
            k.poly(trim, F(s - 0.82, 3.2, 0.1), F(s + 0.82, 3.2, 0.1), F(s + 0.82, 3.34, 0.1), F(s - 0.82, 3.34, 0.1))
        k.box(dark, (0.9, 0.4, 0.1), (s, 0.3, 0.02), F)
    # saints in their niches, in two files between the windows, four storeys of them
    for i in range(7):
        c = -half + 0.35 if i == 0 else half - 0.35 if i == 6 else (bay[i - 1] + bay[i]) / 2
        for e in ((-0.42, 0.42) if 0 < i < 6 else (0,)):
            s = c + e
            upright(k, trim, F, s, 0.6, 15.4, 0.34, 0, 0.22)
            for y in (1.8, 5.2, 8.6, 11.8):
                q = F(s, 0, 0.5)
                k.turned(tan, [(0.22, y - 0.5), (0.3, y - 0.1), (0.3, y)], 5, (q[0], 0, q[2]), angle=30)
                k.turned(trim, [(0.17, y), (0.22, y + 0.8), (0.13, y + 1.35), (0.13, y + 1.6), (0.02, y + 1.8)], 5, (q[0], 0, q[2]), angle=50)
                k.turned(trim, [(0.3, y + 2.0), (0.26, y + 2.3), (0.03, y + 3.1)], 4, (q[0], 0, q[2]), angle=20)
    corbels(k, trim, F, half, 15.8, 0.45, 0.62, 0.7, 0.2)
    k.box(trim, (2 * half, 0.4, 0.6), (0, 15.8, 0.2), F)
    fence(k, trim, off(F, 0.4), -half, half, 16.2, 1.0, 0, 0.55)
    n = 26
    for i in range(n):
        k.box(trim, (0.55, 0.6, 0.35), (mix(-half + 1.6, half - 1.6, (i + 0.5) / n), 17.2, 0.3), F)
    # the roof: steep slates, red dormers with gilt eagles, a stone crest along its ridge
    R, back = 25.6, 5.0
    ridge = (X + back) / 2 + 1.0
    b0, b1 = a0 + 0.4, a1 - 0.4
    for i, (x, sgn) in enumerate(((X - 0.4, 1), (back, -1))):
        k.grid(slate, [[(mix(x, ridge, t), mix(E, R, t), mix(b0, b1, j / 8)) for j in range(9)] for t in (0, 0.33, 0.66, 1)], angle=15)
    for z in (b0, b1):
        k.poly(stone, (back, E, z), (X - 0.4, E, z), (ridge, R + 0.3, z))
    for z in spread(b0, b1, 1.15):
        k.turned(trim, [(0.09, R - 0.1), (0.09, R + 0.5), (0.3, R + 0.7), (0.05, R + 0.9), (0.05, R + 1.2), (0.01, R + 1.3)], 4, (ridge, 0, z), angle=20)
    k.box(trim, (0.3, 0.3, b1 - b0), (ridge, R - 0.1, (b0 + b1) / 2))
    slope = lambda y: mix(X - 0.4, ridge, (y - E) / (R - E))
    for z, y, w in ((a0 + 6.3, 17.2, 0.72), (a1 - 6.3, 17.2, 0.72), (a0 + 3.8, 20.2, 0.52), (a0 + 9.4, 20.2, 0.52), (a1 - 9.4, 20.2, 0.52), (a1 - 3.8, 20.2, 0.52)):
        D = facing(slope(y) + 0.3, z, 1, 0)
        dormer(k, red, red, dark, D, 0, y, 0, w, 1.7, 2.6)
        k.turned(gold, [(0.05, y + 2.6), (0.24, y + 3.0), (0.06, y + 3.2), (0.16, y + 3.5), (0.02, y + 3.7)], 5, (D(0, 0, 0)[0], 0, D(0, 0, 0)[2]), angle=40)
    # its turrets: eight sides, blind arches, a crown of battlements, a slate point
    for z in (a0 + 0.2, (a0 + a1) / 2, a1 - 0.2):
        x, r = X + 0.25, 1.32
        k.turned(stone, [(0.2, 13.4), (r, 15.4), (r, 23.2), (r * 1.22, 23.8), (r * 1.22, 24.4), (r * 0.95, 24.4)], 8, (x, 0, z), turn=math.pi / 8, angle=25)
        k.turned(slate, [(r * 0.98, 24.4), (r * 0.62, 27.4), (0.05, 33.2)], 8, (x, 0, z), turn=math.pi / 8, angle=25)
        k.turned(gold, [(0.04, 33.0), (0.16, 33.4), (0.04, 33.8), (0.12, 34.2), (0.02, 35.6)], 5, (x, 0, z))
        for i in range(8):
            a = TAU * i / 8
            T = facing(x + math.cos(a) * r * 0.93, z + math.sin(a) * r * 0.93, math.cos(a), math.sin(a))
            for y in (16.0, 19.6):
                k.grid(trim, [ogive(T, 0, y, y + 3.0, 0.28, 0.05), ogive(T, 0, y, y + 3.2, 0.42, 0.09)], angle=30)
            a += TAU / 16
            crocket(k, trim, x + math.cos(a) * r * 1.16, 24.2, z + math.sin(a) * r * 1.16, 0.16, 2.6, 1)
    for z in (a0 - 0.2, a1 + 0.2):
        k.box(brick, (1.3, 8.6, 0.9), (ridge + 3.4, 20, z))
        k.turned(trim, [(0.5, 28.6), (0.7, 29.2), (0.3, 30.2), (0.02, 31.6)], 6, (ridge + 3.4, 0, z))
    # flags
    for i, s in enumerate((-half + 3.4, 0.6, 3.4, half - 1.6)):
        p, q = F(s, 16.4, 0.5), F(s - 0.9, 19.4, 2.1)
        k.pipe(door, [p, q], 0.05, 4)
        c = [(flags[0],), (flags[1], flags[2], flags[3]), (flags[2],), (flags[3], white)][i]
        for j, m in enumerate(c):
            u0, u1 = j / len(c), (j + 1) / len(c)
            k.poly(m, F(s - 0.9 + u0 * 1.3, 19.4 - u0 * 0.7, 2.1), F(s - 0.9 + u1 * 1.3, 19.4 - u1 * 0.7, 2.1), F(s - 0.6 + u1 * 1.3, 17.1 - u1 * 0.5, 1.9), F(s - 0.6 + u0 * 1.3, 17.1 - u0 * 0.5, 1.9))
            k.poly(m, F(s - 0.6 + u0 * 1.3, 17.1 - u0 * 0.5, 1.89), F(s - 0.6 + u1 * 1.3, 17.1 - u1 * 0.5, 1.89), F(s - 0.9 + u1 * 1.3, 19.4 - u1 * 0.7, 2.09), F(s - 0.9 + u0 * 1.3, 19.4 - u0 * 0.7, 2.09))
    # what's behind it
    cube(k, tan, -21, 4.2, -21, 5, 0, 11.0, 4, False)
    slated(k, slate, -21.4, 4.6, -21.4, 5.4, 11.0, 17.5, 6, "z")
    cube(k, tan, -12, 4.2, 5, 22, 0, 9.4, 4, False)
    slated(k, roofs, -12.3, 4.4, 4.8, 22.3, 9.4, 14.5, 3, "z")
    for ax, az, c, w in ((-1, 0, -8, 13), (0, -1, -8, 12.5)):
        G = facing(-21 if ax else -8.4, c if ax else -21, ax, az)
        for s in spread(-w, w, 3.6):
            pane(k, trim, dark, G, s, 1.4, 0.8, 2.6)
            pane(k, trim, dark, G, s, 6.0, 0.8, 2.6)

    # --- the old civil registry: white and gilt, three scrolled gables, an archway through its right-hand end
    zc, half, X2 = 32.6, 8.7, 20.4
    F = facing(X2, zc, 1, 0)
    arch = (-half + 0.6, -half + 4.4)     # (toward the town hall)
    for a, b in ((-half, arch[0]), (arch[1], half)):
        wall(k, white, F, a, b, 0, 10.6, 0, 3)
    mid, r = (arch[0] + arch[1]) / 2, 1.9
    head = [F(mid - r, 0, 0), F(mid - r, 3.6, 0)] + [F(mid - r * math.cos(math.pi * i / 8), 3.6 + r * math.sin(math.pi * i / 8), 0) for i in range(1, 8)] + [F(mid + r, 3.6, 0), F(mid + r, 0, 0)]
    out = [F(mid - r, 0, 0), F(mid - r, 3.6, 0)] + [F(mix(mid - r, mid + r, i / 8), 10.6, 0) for i in range(1, 8)] + [F(mid + r, 3.6, 0), F(mid + r, 0, 0)]
    k.grid(white, [out, head], angle=20)
    k.grid(tan, [head, [(x - 13, y, z) for x, y, z in head]], angle=30)
    k.poly(dark, *[(x - 9, y, z) for x, y, z in head])
    for ax, az, w, m in ((0, 1, 9, white), (-1, 0, half, tan)):
        G = facing(X2 - 9, zc + half, 0, 1) if az else facing(X2 - 18, zc, -1, 0)
        wall(k, m, G, -w, w, 0, 10.6, 0, 3.4)
        for s in spread(-w + 1, w - 1, 3.4):
            pane(k, trim, dark, G, s, 1.8, 0.8, 2.6)
            pane(k, trim, dark, G, s, 6.4, 0.8, 2.6)
    wins = [-2.4, 0.6, 3.4, 6.6]
    for i, s in enumerate(wins):
        w = 1.15 if i == 3 else 0.8
        for y, h in ((2.3, 3.0), (6.9, 2.7)):
            k.poly(red, F(s - w - 0.12, y - 0.12, 0.04), F(s + w + 0.12, y - 0.12, 0.04), F(s + w + 0.12, y + h + 0.12, 0.04), F(s - w - 0.12, y + h + 0.12, 0.04))
            k.poly(dark, F(s - w, y, 0.08), F(s + w, y, 0.08), F(s + w, y + h, 0.08), F(s - w, y + h, 0.08))
            for q in ((0,) if w < 1 else (-0.4, 0.4)):
                k.poly(white, F(s + q - 0.08, y, 0.12), F(s + q + 0.08, y, 0.12), F(s + q + 0.08, y + h, 0.12), F(s + q - 0.08, y + h, 0.12))
            k.poly(white, F(s - w, y + h * 0.56, 0.12), F(s + w, y + h * 0.56, 0.12), F(s + w, y + h * 0.56 + 0.14, 0.12), F(s - w, y + h * 0.56 + 0.14, 0.12))
    pane(k, gold, dark, F, mid, 6.9, 1.4, 2.7, 0.12)
    for s in (-half + 0.3, -half + 4.7, -0.9, 2.0, 5.0, half - 0.3):       # (gilt-capped columns, one order over the other)
        for y0, y1 in ((0.9, 5.6), (6.5, 9.8)):
            k.column(white, F, s, 0.18, y0, y1, 0.2, 6)
            k.box(gold, (0.56, 0.3, 0.36), (s, y1 - 0.3, 0.2), F)
    for y, h in ((5.6, 0.8), (9.8, 0.8)):
        k.box(white, (2 * half, h, 0.44), (0, y, 0.12), F)
        k.poly(gold, F(-half + 0.3, y + 0.2, 0.36), F(half - 0.3, y + 0.2, 0.36), F(half - 0.3, y + h - 0.2, 0.36), F(-half + 0.3, y + h - 0.2, 0.36))
    for c, w, h in ((-5.9, 2.7, 4.6), (0.4, 3.5, 7.8), (6.4, 2.3, 4.6)):
        g = [(w, 10.6), (w, 11.0)]
        for i in range(7):
            a = math.pi / 2 * i / 6
            g.append((w * (0.42 + 0.58 * (1 - math.sin(a))), 11.0 + h * 0.55 * (1 - math.cos(a)) + h * 0.05 * i / 6))
        g += [(w * 0.42, 11.0 + h * 0.72), (w * 0.5, 11.0 + h * 0.76)] + [(w * 0.42 * math.cos(math.pi / 2 * i / 4), 11.0 + h * (0.78 + 0.2 * math.sin(math.pi / 2 * i / 4))) for i in range(5)]
        full = [(c - a, y) for a, y in g] + [(c + a, y) for a, y in g[::-1]]
        k.poly(white, *[F(a, y, 0.1) for a, y in full])
        k.grid(gold, [[F(a, y, 0.14) for a, y in full], [F(a, y, -0.3) for a, y in full]], angle=30)
        k.poly(red, F(c - w * 0.2, 11.6, 0.14), F(c + w * 0.2, 11.6, 0.14), F(c + w * 0.2, 11.6 + h * 0.3, 0.14), F(c - w * 0.2, 11.6 + h * 0.3, 0.14))
        k.poly(dark, F(c - w * 0.16, 11.7, 0.17), F(c + w * 0.16, 11.7, 0.17), F(c + w * 0.16, 11.5 + h * 0.3, 0.17), F(c - w * 0.16, 11.5 + h * 0.3, 0.17))
        for a, y, t in ((0, 11.0 + h * 0.98, 2.4 if h > 5 else 1.9), (w * 0.94, 11.1, 1.4), (-w * 0.94, 11.1, 1.4)):
            q = F(c + a, 0, -0.1)
            k.turned(gold, [(0.24, y), (0.3, y + t * 0.4), (0.16, y + t * 0.68), (0.17, y + t * 0.82), (0.02, y + t)], 6, (q[0], 0, q[2]), angle=50)
            if a == 0 and h > 5:      # (Justice, her sword up)
                k.pipe(gold, [(q[0], y + t * 0.6, q[2]), (q[0], y + t * 0.8, q[2] - 0.7), (q[0], y + t * 1.35, q[2] - 0.8)], 0.05, 4)
    for c, w in ((-5.9, 2.6), (0.4, 3.4), (6.4, 2.3)):
        k.grid(slate, [[(X2 - 0.2, 10.7, zc + e * (c + w)) for e in (1,)] + [(X2 - 0.2, 11.0 + w * 1.4, zc + c), (X2 - 0.2, 10.7, zc + c - w)], [(X2 - 17.8, 10.7, zc + c + w), (X2 - 17.8, 11.0 + w * 1.4, zc + c), (X2 - 17.8, 10.7, zc + c - w)]], angle=15)
    for z in (zc + 7.6, zc - 3.2):
        k.box(roofs, (1.0, 6.0, 0.8), (X2 - 4, 11, z))

    # --- the basilica of the Holy Blood: the chapel's flank in the town hall's own line, pale above and brick beyond, its two turrets
    X3, z1, z0, H = 26.0, -3.8, -23.6, 14.4
    cube(k, stone, 6, X3, z0, z1, 0, H, 3.2, False)
    F = facing(X3, (z0 + z1) / 2, 1, 0)
    half = (z1 - z0) / 2
    wall(k, brick, off(F, 0.04), -half, -half + 5.4, 0, H, 0, 2.7)       # (the last bay's brick)
    for s in (-6.6, -3.7, -0.8, 2.1, 5.0, 7.9):
        lancet(k, trim, dark, F, s, 8.0, 12.8, 0.9, 0.08, 0.3, 1, (9.8,))
    for s in (0.4, 3.6, 6.8):
        lancet(k, trim, dark, F, s, 2.4, 5.2, 1.1, 0.05, 0.26, 2, ())
    k.box(sooty, (11.4, 0.5, 0.9), (3.8, 5.8, 0.3), F)
    k.box(trim, (2 * half, 0.4, 0.5), (0, H - 0.3, 0.1), F)
    fence(k, trim, off(F, 0.3), -half, half, H, 1.2, 0, 0.7)
    for s in spread(-half, half, 3.3):
        crocket(k, trim, F(s, 0, 0.2)[0], H - 0.6, F(s, 0, 0.2)[2], 0.26, 3.4, 2)
    slated(k, slate, 6 - 0.3, X3 - 0.2, z0, z1 + 0.3, H, H + 9.0, 0, "z")
    for z in (z0, z1):
        k.poly(brick, (6, H, z), (X3 - 0.2, H, z), ((6 + X3) / 2, H + 9.0, z))
    G = facing((6 + X3) / 2, z0, 0, -1)
    lancet(k, trim, dark, off(G, 0.05), 0, 7, 17, 2.4, 0.08, 0.4, 3, (10, 13))
    # (the round stair turrets, one taller, with their stone caps)
    for x, z, y, r in ((X3 - 0.8, z0 + 0.4, 20.0, 1.35), (X3 - 4.6, z0 + 0.2, 23.0, 1.0)):
        k.turned(tan, [(r, 0), (r, 5), (r, 10), (r, 15), (r, y - 4), (r * 1.25, y - 3.6), (r * 1.25, y - 3.0), (r * 0.95, y - 3.0), (r * 0.95, y + 0.6), (r * 1.2, y + 0.9), (r * 1.15, y + 1.4)], 12, (x, 0, z), angle=35)
        k.turned(trim, [(r * 1.1, y + 1.4), (r * 0.95, y + 3.0), (r * 0.45, y + 4.4), (r * 0.42, y + 5.2), (r * 0.6, y + 5.5), (0.05, y + 7.8)], 12, (x, 0, z), angle=35)
        for i in range(6):
            a = TAU * i / 6
            T = facing(x + math.cos(a) * r * 0.95, z + math.sin(a) * r * 0.95, math.cos(a), math.sin(a))
            bowed(k, dark, trim, T, 0, y - 2.6, y - 0.2, 0.3, 0.1, False, 5)
            bowed(k, dark, trim, off(T, r * 0.05), 0, y - 7.4, y - 5.2, 0.24, 0.1, False, 5)
    # the stairs' front (the Steeghere), black with age, gilt people on it, square to the chapel and facing across the town hall
    W0, W1 = X3 + 0.2, X3 + 10.2
    cube(k, sooty, W0 - 4, W1, z0 - 11, z0 - 0.4, 0, 8.6, 3, True)
    F = facing((W0 + W1) / 2, z0 - 0.4, 0, 1)
    half = (W1 - W0) / 2
    for s, w, y in ((-3.6, 1.0, 3.2), (-1.0, 0.95, 3.2), (2.6, 1.7, 4.4)):
        k.poly(dark, *ogive(F, s, 0, y, w, 0.05))
        k.grid(sooty, [ogive(F, s, 0, y, w, 0.3), ogive(F, s, 0, y + 0.5, w + 0.35, 0.3)], angle=30)
        k.turned(sooty, [(0.5, y + 0.3), (0.14, y + 0.9), (0.2, y + 1.2), (0.02, y + 1.6)], 4, (F(s, 0, 0.3)[0], 0, F(s, 0, 0.3)[2]), angle=20)
        k.poly(dark, F(s - w, 6.0, 0.05), F(s + w, 6.0, 0.05), F(s + w, 7.4, 0.05), F(s + w * 0.6, 7.9, 0.05), F(s - w * 0.6, 7.9, 0.05), F(s - w, 7.4, 0.05))
        for q in (-0.33, 0.33):
            k.box(sooty, (0.12, 1.8, 0.1), (s + q * w, 6.0, 0.08), F)
    for y in (4.9, 5.7, 8.4):
        k.box(sooty, (2 * half, 0.24, 0.5), (0, y, 0.12), F)
    fence(k, sooty, off(F, 0.3), -half, half, 8.7, 1.4, 0, 0.62)
    for s in (-4.8, -2.3, 0.4, 4.7):
        for y in (3.2, 6.1):
            q = F(s, 0, 0.45)
            k.turned(gold, [(0.18, y), (0.24, y + 0.8), (0.13, y + 1.25), (0.14, y + 1.5), (0.02, y + 1.7)], 6, (q[0], 0, q[2]), angle=50)
            k.turned(sooty, [(0.1, y - 0.6), (0.32, y - 0.1), (0.32, y)], 6, (q[0], 0, q[2]), angle=30)
    G = facing(W1, z0 - 5.7, 1, 0)
    for s in (-3, 0, 3):
        pane(k, trim, dark, G, s, 1.4, 0.7, 2.2)
        pane(k, red, dark, G, s, 5.6, 0.7, 1.9)
    return k.node("bruges-town-hall", 6.0, 0.45, 12, broad=True)


BUILD = {"bruges-belfry": bruges_belfry, "bruges-court": bruges_court, "bruges-town-hall": bruges_town_hall}

if __name__ == "__main__":
    import lib
    out = sys.argv[1]
    for name in sys.argv[2:] or BUILD:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
        print("made", name)

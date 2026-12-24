"""New York's great bridges that a model draws whole for City Drive (new-york.py makes them): the Hell Gate Bridge's arch.

Heights are over the water (metres, y up, +x along the heading it's given in src/drive-app/city/icon-places.js, +z to the
right of that), from its known measures and photos anyone may look at.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from bronzes import GROUND  # noqa: E402
from lib import mat  # noqa: E402
from mason import Kit, mix  # noqa: E402
from paris import facing  # noqa: E402

g = GROUND


def member(k, m, p, q, wide, deep):
    """A steel box between two points in an upright plane: `wide` across that, `deep` within it."""
    (x0, y0, z0), (x1, y1, z1) = p, q
    d = math.dist(p, q) or 1
    ux, uy, uz = (x1 - x0) / d, (y1 - y0) / d, (z1 - z0) / d
    flat = math.hypot(ux, uz)
    if flat < 1e-6:
        side, up = (0, 0, 1), (1, 0, 0)
    else:
        side = (-uz / flat, 0, ux / flat)
        up = (uy * side[2] - uz * side[1], uz * side[0] - ux * side[2], ux * side[1] - uy * side[0])
    corner = lambda o, a, b: tuple(o[i] + side[i] * a * wide / 2 + up[i] * b * deep / 2 for i in range(3))  # noqa: E731
    v = [corner(o, a, b) for o in (p, q) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    k.add(m, v, [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], 20)


def hell_gate():
    # The Hell Gate Bridge: a steel arch of 23 panels between two towers of pale granite, 298 m from hinge to hinge, its top
    # 93 m up and drawn out flat toward the towers, its four tracks 43 m over the river on a deck hung from it.
    k = Kit()
    steel, deeper, deck, iron = mat("hg_steel", 0xDAC2B6, 0.6, 0.15), mat("hg_steel_deep", 0xC09A94, 0.6, 0.15), mat("hg_deck", 0xA98A80, 0.75, 0.1), mat("hg_iron", 0x6B4B47, 0.7, 0.2)
    stones = [mat("hg_stone_0", 0xD5CBB7, 0.92), mat("hg_stone_1", 0xD0C6B1, 0.92)]
    trim, shade = mat("hg_trim", 0xDFD7C6, 0.9), mat("hg_shade", 0x6F675A, 0.95)
    y0 = g  # (the water's own height in the model)
    half, n, plane, rail = 148.95, 23, 9.15, 43.6
    low = lambda t: y0 + 14 + 67 * (1 - (1 - t) ** 2)  # noqa: E731
    deep = [(0, 43), (0.09, 32), (0.18, 25), (0.3, 19.3), (0.5, 14.8), (0.75, 12.4), (1, 12)]

    def depth(t):
        for (a, da), (b, db) in zip(deep, deep[1:]):
            if t <= b:
                return mix(da, db, (t - a) / (b - a))
        return deep[-1][1]

    xs = [-half + 2 * half * i / n for i in range(n + 1)]
    ts = [1 - abs(x) / half for x in xs]
    bottom, top = [low(t) for t in ts], [low(t) + depth(t) for t in ts]
    for z in (-plane, plane):
        for i in range(n):
            a, b = (xs[i], bottom[i], z), (xs[i + 1], bottom[i + 1], z)
            c, d = (xs[i], top[i], z), (xs[i + 1], top[i + 1], z)
            member(k, deeper if min(ts[i], ts[i + 1]) < 0.12 else steel, a, b, 2.0, 2.7)
            member(k, steel, c, d, 1.5, 1.5)
            # (Its diagonals lean in from the top toward the middle.)
            if i < n // 2:
                member(k, steel, c, b, 1.0, 0.95)
            elif i > n // 2:
                member(k, steel, a, d, 1.0, 0.95)
            else:
                member(k, steel, c, b, 0.8, 0.7)
                member(k, steel, a, d, 0.8, 0.7)
        for i in range(n + 1):
            member(k, steel, (xs[i], bottom[i], z), (xs[i], top[i], z), 1.0, 1.0)
            # The hangers down to the deck, where the arch is over it.
            if bottom[i] > y0 + rail + 1:
                member(k, steel, (xs[i], bottom[i], z), (xs[i], y0 + rail - 1.5, z), 0.55, 0.7)
    # From one side to the other: a strut at every joint and a cross in every panel, over the top and under.
    for line, w in ((top, 0.8), (bottom, 1.0)):
        for i in range(n + 1):
            if abs(line[i] - (y0 + rail + 3)) > 4.5:
                member(k, steel, (xs[i], line[i], -plane), (xs[i], line[i], plane), w, w)
        for i in range(n):
            if min(abs(line[i] - (y0 + rail + 3)), abs(line[i + 1] - (y0 + rail + 3))) > 4.5 and (line[i] - y0 - rail - 3) * (line[i + 1] - y0 - rail - 3) > 0:
                member(k, steel, (xs[i], line[i], -plane), (xs[i + 1], line[i + 1], plane), 0.5, 0.45)
                member(k, steel, (xs[i], line[i], plane), (xs[i + 1], line[i + 1], -plane), 0.5, 0.45)
    # The deck: its floor on a beam at every joint, a deep girder in each of the arch's planes, a walk outside each with a rail.
    reach = half + 4
    k.box(deck, (2 * reach, 0.5, 2 * 13.4), (0, y0 + rail - 0.95, 0))
    for z in (-plane, plane):
        k.box(deeper, (2 * reach, 2.6, 0.5), (0, y0 + rail - 3.2, z))
    for z in (-13.4, 13.4):
        k.box(steel, (2 * reach, 1.0, 0.25), (0, y0 + rail - 1.4, z))
        for y in (0.35, 0.75, 1.15):
            k.box(iron, (2 * reach, 0.07, 0.07), (0, y0 + rail - 0.4 + y, z))
        for i in range(round(2 * reach / 3.2) + 1):
            k.box(iron, (0.1, 1.2, 0.1), (-reach + i * 3.2, y0 + rail - 0.45, z))
    for x in xs:
        k.box(deeper, (0.6, 1.9, 2 * 13.2), (x, y0 + rail - 2.9, 0))
    # The wires over its tracks, on a beam across at every third joint.
    for i in range(3, n - 1, 3):
        if bottom[i] > y0 + rail + 12:
            k.box(iron, (0.35, 0.5, 2 * plane), (xs[i], y0 + rail + 7.6, 0))

    # The towers: a plinth, a shaft of coursed granite, and over the tracks an arch through each way under a crown of
    # battlements on corbels.
    X, W, L = 164.6, 17.2, 11.5  # (its middle; half its width across the tracks, and along them)
    for s in (-1, 1):
        cx = s * X
        k.box(stones[1], (2 * L + 5, 9.0, 2 * W + 5), (cx, y0 - 4, 0), taper=0.97)
        k.box(trim, (2 * L + 3.4, 0.8, 2 * W + 3.4), (cx, y0 + 5.0, 0))
        y, c = y0 + 5.8, 0
        while y < y0 + rail - 1.4:
            h = min(3.05, y0 + rail - 1.4 - y)
            t = 1 + 0.045 * (1 - (y - y0) / rail)
            k.box(stones[c % 2], (2 * L * t, h, 2 * W * t), (cx, y, 0), taper=1 - 0.003)
            y += h
            c += 1
        k.box(trim, (2 * L + 1.3, 0.9, 2 * W + 1.3), (cx, y0 + rail - 1.4, 0))
        # (Arrow slits, and the arch's thrust taken on a block of stone.)
        for z in (-W, W):
            F = facing(cx, z * 1.012, 0, math.copysign(1, z))
            for yy in (14, 26, 36):
                k.box(shade, (0.75, 3.2, 0.3), (0, y0 + yy, 0.05), F)
        for z in (-plane, plane):
            k.box(trim, (4.2, 7.5, 5.0), (s * (half + 2.2), y0 + 9.6, z), taper=0.8)
        a, b = y0 + rail - 0.5, y0 + 68.0
        for sx in (-1, 1):
            F = facing(cx + sx * L, 0, sx, 0)
            k.arch(stones[0], F, -W, W, a, b, 0, 8.3, y0 + rail + 11.5, thick=3.4, n=14, hood=(1.0, 0.35), rear=True)
        for sz in (-1, 1):
            F = facing(cx, sz * W, 0, sz)
            k.arch(stones[0], F, -L, L, a, b, 0, 3.6, y0 + 61.0, foot=y0 + 50.5, thick=3.4, n=12, hood=(0.8, 0.3), rear=True)
            k.box(trim, (9.4, 0.7, 1.5), (0, y0 + 49.8, 0.4), F)
            for i in range(7):
                k.box(trim, (0.4, 1.1, 0.4), (-3 + i, y0 + 50.5, 0.75), F)
            k.box(trim, (7.4, 0.25, 0.6), (0, y0 + 51.6, 0.75), F)
        # The corners' pilasters, the course over the arches, the corbels, the roof and its battlements.
        for sx in (-1, 1):
            for sz in (-1, 1):
                k.box(stones[1], (4.6, b - a, 4.6), (cx + sx * (L - 1.9), a, sz * (W - 1.9)))
        k.box(trim, (2 * L + 1.4, 0.7, 2 * W + 1.4), (cx, y0 + 67.6, 0))
        k.box(stones[1], (2 * L + 0.6, 2.4, 2 * W + 0.6), (cx, y0 + 68.3, 0))
        for sx, sz, long in ((1, 0, W), (-1, 0, W), (0, 1, L), (0, -1, L)):
            F = facing(cx + sx * (L + 0.3), sz * (W + 0.3), sx, sz)
            count = round(2 * long / 2.0)
            for i in range(count):
                k.box(trim, (0.9, 1.5, 1.1), (-long + (i + 0.5) * 2 * long / count, y0 + 69.2, 0.45), F)
        k.box(trim, (2 * L + 3.0, 0.7, 2 * W + 3.0), (cx, y0 + 70.7, 0))
        for sx, sz, long in ((1, 0, W + 1.4), (-1, 0, W + 1.4), (0, 1, L + 1.4), (0, -1, L + 1.4)):
            F = facing(cx + sx * (L + 1.4), sz * (W + 1.4), sx, sz)
            k.box(stones[0], (2 * long, 1.7, 0.9), (0, y0 + 71.4, -0.45), F)
            count = round(long / 2.1)
            for i in range(count):
                k.box(stones[0], (2.3, 1.7, 0.9), (-long + (i + 0.5) * 2 * long / count, y0 + 73.1, -0.45), F)
                k.box(trim, (2.5, 0.3, 1.1), (-long + (i + 0.5) * 2 * long / count, y0 + 74.8, -0.45), F)
        for sx in (-1, 1):
            for sz in (-1, 1):
                k.box(stones[1], (4.4, 4.6, 4.4), (cx + sx * (L - 0.6), y0 + 71.4, sz * (W - 0.6)))
                k.box(trim, (4.9, 0.5, 4.9), (cx + sx * (L - 0.6), y0 + 76.0, sz * (W - 0.6)))
    return k.node("hell-gate", 8.0, 0.5, 10, False, True)

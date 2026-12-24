"""What New York puts up for the holidays, for City Drive (new-york.py makes it): the great spruce at Rockefeller Center with its star,
and the trumpeting angels down the gardens before it (icon-places.js's `season` says which weeks), and those gardens, there all year.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
from bronzes import GROUND, bronze, jet, water, spray  # noqa: E402
from lib import mat  # noqa: E402
from mason import TAU, Kit, mix  # noqa: E402

g = GROUND
# How much higher than the rink's edge the walk is at each of the gardens' six beds, from the rink up to Fifth Avenue.
RISE = (0.0, 0.1, 0.28, 0.46, 0.6, 0.66)


def rockefeller_tree():
    # A Norway spruce 23 m tall behind the gilded Prometheus, fifty thousand little lights of every colour on it (some of them here)
    # and a star of white crystal at its tip. The ground's middle is the rink's (rockefeller-rink), +x down the gardens.
    k, dice = Kit(), random.Random(24)
    needles, bark, crystal = mat("rt_needles", 0x47744A, 0.95, 0, 0x1E4A24, 0.12), mat("rt_bark", 0x4A3A2C, 0.95), mat("rt_star", 0xFFFFFF, 0.3, 0, 0xFFFBEA, 1.6)
    lamps = [mat("rt_lamp%d" % i, c, 0.4, 0, c, 1.6) for i, c in enumerate((0xFF2A1C, 0xFFB020, 0x2F6BFF, 0x1FD45A, 0xFF4FBE, 0xFFE9B8))]
    X, foot, tall, wide, tiers = -18.6, g + 2.2, 20.6, 5.9, 31
    k.pipe(bark, [(X, g - 0.4, 0), (X, foot + 3, 0)], 0.42, 9)
    k.turned(bark, [(1.9, g), (1.9, g + 0.75), (1.75, g + 0.85), (0.01, g + 0.85)], 20, (X, 0, 0), angle=30)
    n = 40
    skirt = []
    for t in range(tiers):
        u = t / (tiers - 1)
        r, v = wide * (1 - u) ** 0.86 + 0.28, foot + tall * u
        drop = 1.5 * (1 - u * 0.5)
        r *= dice.uniform(0.9, 1.05)
        turn = dice.random() * TAU
        reach = [r * (1 + (0.08 if j % 2 else -0.14) + dice.uniform(-0.11, 0.09)) for j in range(n)]
        sag = [dice.uniform(-0.3, 0.26) * (1 - u * 0.6) for _ in range(n)]
        at = lambda j, q, h: (X + math.cos(turn + TAU * j / n) * q, h, math.sin(turn + TAU * j / n) * q)  # noqa: E731,B023
        k.grid(needles, [[at(j, r * 0.22, v + drop * 1.1) for j in range(n)], [at(j, reach[j] * 0.68, v + drop * 0.42 + sag[j]) for j in range(n)],
                         [at(j, reach[j], v - drop * 0.12 + sag[j]) for j in range(n)], [at(j, reach[j] * 0.8, v - drop * 0.3 + sag[j]) for j in range(n)], [at(j, r * 0.3, v - drop * 0.1) for j in range(n)]], True, 50)
        skirt.append((r, v, drop, turn, reach, sag))
    # The lights, all over the boughs, as many to a metre at the top as at the foot.
    for i in range(2300):
        t = min(range(tiers), key=lambda q: abs(q / (tiers - 1) - (1 - math.sqrt(1 - (i + 0.5) / 2300 * 0.995))))
        r, v, drop, turn, reach, sag = skirt[t]
        j, q = dice.randrange(n), dice.uniform(0.6, 1.02)
        h = v + (mix(drop * 0.42, -drop * 0.12, (q - 0.68) / 0.32) if q > 0.68 else mix(drop * 1.1, drop * 0.42, (q - 0.22) / 0.46)) + sag[j]
        x, z, s = X + math.cos(turn + TAU * j / n) * reach[j] * q, math.sin(turn + TAU * j / n) * reach[j] * q, 0.15
        out = (math.cos(turn + TAU * j / n) * 0.07, math.sin(turn + TAU * j / n) * 0.07)
        p = [(x + out[0], h + 0.05 + s, z + out[1]), (x + out[0] + s, h + 0.05 - s, z + out[1]), (x + out[0] - s * 0.5, h + 0.05 - s, z + out[1] + s * 0.87), (x + out[0] - s * 0.5, h + 0.05 - s, z + out[1] - s * 0.87)]
        k.add(lamps[dice.choice((0, 0, 1, 1, 2, 2, 3, 4, 5))], p, [(0, 1, 2), (0, 2, 3), (0, 3, 1), (1, 3, 2)], 179)
    # The star: spikes every way, the longest straight up and across.
    top = foot + tall + 1.75
    for a in range(26):
        up = math.asin(1 - 2 * (a + 0.5) / 26)
        w = a * 2.39996
        d = (math.cos(up) * math.cos(w), math.sin(up), math.cos(up) * math.sin(w))
        long = 0.75 + 0.7 * (a % 3 == 0)
        k.pipe(crystal, [(X, top, 0), (X + d[0] * long, top + d[1] * long, d[2] * long)], [0.13, 0.012], 4, caps=False, angle=20)
    for d in ((0, 1.75, 0), (0, -1.2, 0), (0, 0, 1.45), (0, 0, -1.45), (1.45, 0, 0), (-1.45, 0, 0)):
        k.pipe(crystal, [(X, top, 0), (X + d[0], top + d[1], d[2])], [0.2, 0.015], 4, caps=False, angle=20)
    # The angels, six a side on the gardens' beds: wire and white lights, wide feathered wings, long gilt trumpets held up to the tree.
    white, feather, gold = mat("rt_angel", 0xDCD6C6, 0.7, 0, 0xFFF0D0, 0.16), mat("rt_feather", 0xF1EDE2, 0.7, 0, 0xFFF2D6, 0.24), mat("rt_gilt", 0xD9B04E, 0.3, 0.6, 0xE0B04A, 0.2)
    glint = mat("rt_glint", 0xFFF3D8, 0.4, 0, 0xFFEBC0, 1.8)
    for i in range(6):
        for e in (-1, 1):
            x, z, h, big = 20.6 + i * 9.4, e * 2.1, g + RISE[i], 0.84
            P = lambda a, v, d: (x - a * big, h + 0.45 + v * big, z + d * big)  # noqa: E731,B023
            up = lambda line: [(r * big, h + 0.45 + v * big) for r, v in line]  # noqa: E731,B023
            k.turned(white, up([(0.66, 0), (0.5, 0.5), (0.3, 1.05), (0.19, 1.5), (0.27, 1.8), (0.25, 1.95), (0.09, 2.07), (0.08, 2.17)]), 12, (x, 0, z), angle=35)
            for v, r in ((0.02, 0.68), (0.55, 0.47), (1.05, 0.31), (1.5, 0.21)):
                k.turned(feather, up([(r, v - 0.03), (r + 0.04, v), (r, v + 0.04)]), 12, (x, 0, z), angle=60)
            k.ball(white, 0.155 * big, P(0.03, 2.31, 0), (1, 1.2, 0.95), 9, 7)
            k.pipe(gold, [P(0.02 + math.cos(TAU * q / 8) * 0.2, 2.56, math.sin(TAU * q / 8) * 0.2) for q in range(9)], 0.018, 3, caps=False)
            for side in (-1, 1):
                # Its long feathers, then two rows of shorter ones over their roots.
                for row, (n, a0, a1, l0, l1, wide, off) in enumerate(((9, 1.28, -0.62, 1.75, 0.95, 0.17, 0.0), (7, 1.2, -0.45, 1.1, 0.62, 0.15, 0.05), (5, 1.05, -0.2, 0.6, 0.4, 0.13, 0.09))):
                    for q in range(n):
                        u = q / (n - 1)
                        a, l = mix(a0, a1, u), mix(l0, l1, u ** 0.8)
                        root, c, si = (0.16 + 0.1 * (1 - u), 1.85 - 0.35 * u), math.cos(a), math.sin(a)
                        back = lambda t: -0.14 - 0.34 * t ** 1.5 + off + 0.012 * (q % 2)  # noqa: E731,B023
                        T = lambda t, w: P(back(t), root[1] + si * l * t + c * w, side * (root[0] + c * l * t - si * w))  # noqa: E731,B023
                        k.poly(feather, T(0, -wide * 0.3), T(0.55, -wide * 0.55), T(0.9, -wide * 0.4), T(1, 0), T(0.9, wide * 0.4), T(0.55, wide * 0.55), T(0, wide * 0.3))
                        if row == 0:
                            X0, Y0, Z0 = T(1, 0)
                            k.box(glint, (0.05, 0.05, 0.05), (X0, Y0, Z0))
                k.pipe(white, [P(0.02, 1.93, side * 0.22), P(0.3, 1.78, side * 0.3), P(0.62, 2.18, side * 0.07)], [0.08, 0.06, 0.04], 5, angle=80)
            k.pipe(gold, [P(0.15, 2.3, 0), P(1.62, 3.12, 0)], [0.02, 0.032], 6, angle=80)
            k.pipe(gold, [P(1.62, 3.12, 0), P(1.8, 3.22, 0), P(1.9, 3.28, 0)], [0.032, 0.09, 0.2], 10, caps=False, angle=80)
    # Little white lights over the hedges and bushes of the beds (channel_gardens).
    def light(x, h, z, s=0.03):
        k.add(glint, [(x, h + s, z), (x + s, h - s, z), (x - s * 0.5, h - s, z + s * 0.87), (x - s * 0.5, h - s, z - s * 0.87)], [(0, 1, 2), (0, 2, 3), (0, 3, 1), (1, 3, 2)], 179)

    for i in range(6):
        x, h = 23.7 + i * 9.4, g + RISE[i]
        for e in (-1, 1):
            for j in range(34):
                light(x + mix(-3.4, 3.4, (j + dice.random()) / 34), h + (0.74 if j % 3 else 0.5), e * (2.05 + (dice.uniform(-0.25, 0.25) if j % 3 else 0.3)))
            for j in range(16):
                a, v = j * 2.4, mix(-0.3, 0.95, j / 15)
                r = 0.44 * math.sqrt(max(0, 1 - v * v))
                light(x + 3.05 + math.cos(a) * r, h + 0.78 + 0.42 * v, e * 1.35 + math.sin(a) * r)
    return k.node("rockefeller-tree", 5.0, 0.5, 12)


def channel_gardens():
    # The Channel Gardens: the walk from Fifth Avenue down to the rink between the two low buildings, six granite pools in a row down its
    # middle, each with clipped hedges and flowers at its ends and a bronze sea creature spouting into it. The same middle as the rink's.
    k, dice = Kit(), random.Random(6)
    stone, lip, soil = mat("cg_granite", 0x9A958A, 0.7), mat("cg_rim", 0xB3AD9F, 0.65), mat("cg_soil", 0x4B3B2C, 1.0)
    hedge, leaf = mat("cg_hedge", 0x3F6236, 1.0), mat("cg_leaf", 0x5C8143, 1.0)
    blooms = [mat("cg_bloom%d" % i, c, 0.8) for i, c in enumerate((0xF4F1E6, 0xC8323A, 0xE9B53C))]
    metal, wet, foam = bronze(), water(), spray()
    box = lambda m, x0, z0, x1, z1, h0, h1: k.box(m, (x1 - x0, h1 - h0, z1 - z0), ((x0 + x1) / 2, h0, (z0 + z1) / 2))  # noqa: E731
    for i in range(6):
        x, g = 23.7 + i * 9.4, GROUND + RISE[i]
        x0, x1, w = x - 3.9, x + 3.9, 2.75
        # The kerb round it, a wider coping on top.
        for a, b, c, d in ((x0, -w, x1, -w + 0.35), (x0, w - 0.35, x1, w), (x0, -w + 0.35, x0 + 0.35, w - 0.35), (x1 - 0.35, -w + 0.35, x1, w - 0.35)):
            box(stone, a, b, c, d, g - 0.5, g + 0.38)
            box(lip, a - 0.05, b - 0.05, c + 0.05, d + 0.05, g + 0.38, g + 0.46)
        box(soil, x0 + 0.3, -w + 0.3, x1 - 0.3, w - 0.3, g - 0.4, g + 0.34)
        # The pool in the middle of it, one end to the other, with its own low rim.
        p0, p1, q = x - 2.5, x + 2.5, 0.95
        for a, b, c, d in ((p0, -q, p1, -q + 0.2), (p0, q - 0.2, p1, q), (p0, -q, p0 + 0.2, q), (p1 - 0.2, -q, p1, q)):
            box(lip, a, b, c, d, g, g + 0.52)
        k.poly(wet, (p0 + 0.1, g + 0.45, -q + 0.1), (p1 - 0.1, g + 0.45, -q + 0.1), (p1 - 0.1, g + 0.45, q - 0.1), (p0 + 0.1, g + 0.45, q - 0.1))
        # Its sea creature at the avenue's end: a rider's body rising from a fish's tail, a jet from its mouth.
        c = p1 - 0.3
        k.turned(metal, [(0.34, g + 0.4), (0.3, g + 0.62), (0.2, g + 0.74)], 10, (c, 0, 0), angle=40)
        k.pipe(metal, [(c + 0.05, g + 0.7, 0), (c + 0.12, g + 1.0, 0), (c - 0.02, g + 1.3, 0)], [0.2, 0.17, 0.13], 8)
        k.ball(metal, 0.13, (c - 0.08, g + 1.46, 0), (1.1, 1.1, 0.95), 8, 6)
        for e in (-1, 1):
            k.pipe(metal, [(c + 0.05, g + 0.75, e * 0.12), (c - 0.2, g + 0.8, e * 0.42), (c - 0.42, g + 1.05, e * 0.5), (c - 0.3, g + 1.3, e * 0.42)], [0.13, 0.1, 0.06, 0.03], 6)
            k.pipe(metal, [(c + 0.02, g + 1.22, e * 0.12), (c - 0.2, g + 1.08, e * 0.26), (c - 0.4, g + 1.2, e * 0.12)], [0.06, 0.05, 0.04], 5)
        jet(k, foam, (c - 0.2, g + 1.42, 0), (c - 2.3, g + 0.46, 0), 0.5, 0.03, 9)
        # Hedges along the sides, a corner bush at each end, flowers between.
        for e in (-1, 1):
            box(hedge, x0 + 0.42, e * 2.05 - 0.28 if e > 0 else -2.05 - 0.28, x1 - 0.42, e * 2.05 + 0.28 if e > 0 else -2.05 + 0.28, g + 0.3, g + 0.72)
            k.ball(leaf, 0.42, (x1 - 0.85, g + 0.78, e * 1.35), (1, 0.95, 1), 10, 7)
            # Low leaves all over the bed between the hedge and the pool, a bumpy mound of them.
            rows = [[(mix(x0 + 0.45, x1 - 0.45, q / 13), g + 0.36 + (0.1 + dice.uniform(-0.05, 0.05) if 0 < q < 13 and 0 < r < 3 else 0), e * mix(0.98, 1.8, r / 3)) for q in range(14)] for r in range(4)]
            k.grid(leaf, rows if e < 0 else rows[::-1], angle=20)
        for a0, a1 in ((x0 + 0.45, p0 - 0.02), (p1 + 0.02, x1 - 0.45)):
            rows = [[(mix(a0, a1, q / 3), g + 0.36 + (0.1 + dice.uniform(-0.04, 0.05) if 0 < q < 3 else 0), mix(-0.98, 0.98, r / 4)) for q in range(4)] for r in range(5)]
            k.grid(leaf, rows, angle=20)
        for _ in range(150):
            a, b = dice.uniform(x0 + 0.5, x1 - 0.5), dice.choice((-1, 1)) * dice.uniform(1.05, 1.75)
            if abs(a - x) > 2.65 and dice.random() < 0.6:
                b *= dice.random()
            h, turn = g + 0.47 + dice.uniform(0.0, 0.07), dice.random() * TAU
            r = dice.uniform(0.1, 0.16)
            ray = lambda j, q, up: (a + math.cos(turn + TAU * j / 10) * r * q, h + up, b + math.sin(turn + TAU * j / 10) * r * q)  # noqa: E731,B023
            # (Five petals round a middle, each a little up at its tip.)
            k.add(blooms[(i + dice.randrange(5) // 4) % 3], [(a, h, b)] + [ray(j, 1 if j % 2 == 0 else 0.42, 0.035 if j % 2 == 0 else 0.01) for j in range(10)], [(0, j % 10 + 1, (j + 9) % 10 + 1) for j in range(10)], 179)
    return k.node("channel-gardens", 2.0, 0.4, 8)

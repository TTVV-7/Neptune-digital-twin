"""What New York puts up for the holidays, for City Drive (new-york.py makes it): the great spruce at Rockefeller Center with its star,
and the trumpeting angels down the gardens before it. icon-places.js's `season` says which weeks it stands.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
from bronzes import GROUND  # noqa: E402
from lib import mat  # noqa: E402
from mason import TAU, Kit, mix  # noqa: E402

g = GROUND


def rockefeller_tree():
    # A Norway spruce 23 m tall behind the gilded Prometheus, fifty thousand little lights of every colour on it (some of them here)
    # and a star of white crystal at its tip. The ground's middle is the rink's (rockefeller-rink), +x down the gardens.
    k, dice = Kit(), random.Random(24)
    needles, bark, crystal = mat("rt_needles", 0x47744A, 0.95), mat("rt_bark", 0x4A3A2C, 0.95), mat("rt_star", 0xFFFFFF, 0.3, 0, 0xFFFBEA, 1.6)
    lamps = [mat("rt_lamp%d" % i, c, 0.4, 0, c, 1.0) for i, c in enumerate((0xFF2A1C, 0xFFB020, 0x2F6BFF, 0x1FD45A, 0xFF4FBE, 0xFFE9B8))]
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
        x, z, s = X + math.cos(turn + TAU * j / n) * reach[j] * q, math.sin(turn + TAU * j / n) * reach[j] * q, 0.1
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
    # The angels, six a side: white wire, wide wings, long gilt trumpets held up to the tree.
    white, gold = mat("rt_angel", 0xF4F2EA, 0.5, 0, 0xF6F0DC, 0.45), mat("rt_gilt", 0xD9B04E, 0.3, 0.6, 0xE0B04A, 0.25)
    for i in range(5):
        for e in (-1, 1):
            x, z = 21.5 + i * 6.8, e * 3.1
            P = lambda a, v, d: (x - a, g + v, z + d)  # noqa: E731,B023
            k.turned(white, [(0.62, g + 0.35), (0.42, g + 0.9), (0.2, g + 1.65), (0.24, g + 1.95), (0.08, g + 2.15)], 9, (x, 0, z), angle=60)
            k.ball(white, 0.16, P(0.02, 2.3, 0), (1, 1.15, 1), 7, 5)
            for s in (-1, 1):
                k.grid(white, [[P(-0.12, 1.95, s * 0.1), P(-0.2, 2.75, s * 0.75), P(-0.3, 2.95, s * 1.15)], [P(-0.12, 1.5, s * 0.1), P(-0.25, 1.75, s * 0.8), P(-0.35, 2.2, s * 1.3)], [P(-0.1, 1.2, s * 0.08), P(-0.2, 1.2, s * 0.45), P(-0.3, 1.5, s * 0.95)]], angle=60)
                k.pipe(white, [P(0.05, 1.9, s * 0.2), P(0.35, 1.8, s * 0.26), P(0.6, 2.15, s * 0.08)], 0.05, 4, angle=80)
            k.pipe(gold, [P(0.12, 2.28, 0), P(1.55, 3.05, 0)], [0.025, 0.035], 5, angle=80)
            k.pipe(gold, [P(1.55, 3.05, 0), P(1.75, 3.16, 0), P(1.86, 3.22, 0)], [0.035, 0.1, 0.22], 8, caps=False, angle=80)
            k.box(bark, (1.3, 0.35, 1.3), (x, g, z))
    return k.node("rockefeller-tree", 5.0, 0.5, 12)

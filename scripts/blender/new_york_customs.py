"""The Custom House on Bowling Green for City Drive (new-york.py makes it): a palace of grey granite, with the four continents in
marble on their blocks before it (metres, y up, +x uptown along Broadway, +z to the right of that; details from photos anyone may
look at, its outline the map's).
"""
import math
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(__file__))
import sculpt  # noqa: E402
from bronzes import GROUND  # noqa: E402
from lib import mat  # noqa: E402
from mason import TAU, Frame, Kit, mix  # noqa: E402
from new_york_corners import Walls, course  # noqa: E402
from new_york_midtown import put, y  # noqa: E402
from new_york_round import pierce  # noqa: E402

g = GROUND


def continent(kind):
    """One of the four groups: a great seated woman with those about her, 1 high from the block to the crown of her head, looking
    along +x. 0: Asia, bolt upright, a tiger at her side and the bowed behind her; 1: America, leaning forward to rise, a kneeling man
    at her wheel; 2: Europe, crowned, an arm on a pile of books, a hooded woman behind her; 3: Africa, asleep between a lion and a sphinx."""
    lean, drop, head = ((0.0, 0.0, 0.0), (0.09, 0.0, 0.02), (0.0, 0.0, 0.015), (0.03, -0.045, -0.02))[kind]

    def field(P):
        x, yy, z = P[..., 0], P[..., 1], P[..., 2]
        melt, limb, egg = sculpt.melt, sculpt.limb, sculpt.egg
        box = lambda c, h, r=0.02: np.linalg.norm(np.maximum(np.abs(P - np.array(c)) - np.array(h) + r, 0), axis=-1) - r  # noqa: E731
        # The seat, its high back, and the rock they're all on.
        d = np.minimum(box((-0.13, 0.19, 0), (0.17, 0.2, 0.19)), box((-0.27, 0.33, 0), (0.045, 0.3 if kind != 1 else 0.2, 0.2 if kind != 3 else 0.26), 0.03))
        d = np.minimum(d, box((0.0, 0.02, 0), (0.4, 0.045, 0.42), 0.02))
        # Her: hips, breast, shoulders, neck.
        cx = -0.05 + lean
        t = limb(P, (-0.08, 0.44, 0), (cx, 0.66, 0), 0.105, 0.095)
        t = melt(t, egg(P, (cx + 0.005, 0.69, 0), (0.085, 0.095, 0.125)), 0.03)
        for e in (-1, 1):
            t = melt(t, egg(P, (cx + 0.075, 0.685, e * 0.055), (0.04, 0.045, 0.048)), 0.02)
        t = melt(t, limb(P, (cx - 0.005, 0.755, -0.115), (cx - 0.005, 0.755, 0.115), 0.047, 0.047), 0.03)
        h = (cx + 0.02 + (0.05 if kind == 3 else 0), 0.905 + drop, head * 2)
        t = melt(t, limb(P, (cx, 0.76, 0), (h[0] - 0.015, h[1] - 0.03, h[2]), 0.038, 0.034), 0.02)
        # Her head, with a face and its hair; a crown, a hood or a star over it.
        t = melt(t, egg(P, h, (0.056, 0.072, 0.05)), 0.008)
        t = melt(t, egg(P, (h[0] + 0.056, h[1] - 0.004, h[2]), (0.014, 0.018, 0.009)), 0.01)
        t = melt(t, egg(P, (h[0] - 0.018, h[1] + 0.018, h[2]), (0.062, 0.066, 0.062)) + 0.004 * np.sin(yy * 210 + z * 90), 0.01)
        if kind in (1, 2):
            t = melt(t, np.maximum(np.abs(np.hypot(x - h[0] + 0.012, z - h[2]) - 0.058) - 0.01, np.abs(yy - h[1] - 0.062) - 0.016 - 0.01 * np.sin(np.arctan2(z - h[2], x - h[0]) * 8)), 0.006)
        elif kind == 0:
            t = melt(t, limb(P, (h[0] - 0.02, h[1] + 0.07, 0), (h[0] - 0.02, h[1] + 0.125, 0), 0.034, 0.014), 0.012)
        else:
            t = melt(t, egg(P, (h[0] - 0.035, h[1] - 0.05, h[2]), (0.062, 0.12, 0.085)), 0.015)
        # Her knees apart under the gown, the cloth falling between them to her feet in long folds.
        for e in (-1, 1):
            knee, foot = (0.2 + (0.03 if kind == 1 and e > 0 else 0), 0.42, e * 0.105), (0.24 - (0.1 if kind == 1 and e < 0 else 0), 0.09, e * 0.1)
            t = melt(t, limb(P, (-0.06, 0.43, e * 0.075), knee, 0.09, 0.07), 0.04)
            t = melt(t, limb(P, knee, foot, 0.066, 0.05), 0.03)
            t = melt(t, limb(P, (foot[0], 0.075, foot[2]), (foot[0] + 0.075, 0.065, foot[2] * 1.1), 0.032, 0.022), 0.02)
        fold = 0.011 * np.sin(z * 105 + 2.2 * np.sin(yy * 9)) * np.clip((0.46 - yy) * 5, 0, 1)
        t = melt(t, np.maximum(egg(P, (0.13, 0.24, 0), (0.125, 0.27, 0.185)) + fold, 0.055 - yy), 0.03)
        t = melt(t, np.maximum(np.abs((yy - 0.66) * 0.8 + z * 0.55) - 0.035, np.maximum(limb(P, (-0.08, 0.44, 0), (cx, 0.70, 0), 0.118, 0.112), 0.45 - yy)) + 0.005 * np.sin((yy - z) * 110), 0.01)
        # Her arms: what each one holds or rests on.
        S = [(cx - 0.005, 0.75, e * 0.145) for e in (-1, 1)]
        (el, hl), (er, hr) = (
            (((0.03, 0.575, -0.2), (0.17, 0.52, -0.13)), ((0.03, 0.575, 0.2), (0.17, 0.52, 0.13))),
            (((0.05, 0.6, -0.23), (0.2, 0.56, -0.16)), ((0.1, 0.62, 0.23), (0.27, 0.6, 0.2))),
            (((-0.02, 0.6, -0.26), (0.1, 0.58, -0.3)), ((0.04, 0.6, 0.21), (0.2, 0.52, 0.1))),
            (((-0.03, 0.63, -0.27), (0.1, 0.6, -0.33)), ((0.0, 0.62, 0.27), (0.02, 0.58, 0.37))))[kind]
        for a, b, c in ((S[0], el, hl), (S[1], er, hr)):
            t = melt(t, limb(P, a, b, 0.045, 0.036), 0.02)
            t = melt(t, limb(P, b, c, 0.038, 0.024), 0.015)
        d = np.minimum(d, t)

        def someone(hip, chest, hd, knees, hands, m=1.0):
            # One of those about her, crouching or bent.
            q = limb(P, hip, chest, 0.072 * m, 0.078 * m)
            q = melt(q, egg(P, hd, (0.046 * m, 0.056 * m, 0.043 * m)), 0.02)
            q = melt(q, limb(P, chest, hd, 0.045 * m, 0.03 * m), 0.02)
            for (kn, ft), hand in zip(knees, hands):
                q = melt(q, limb(P, hip, kn, 0.06 * m, 0.042 * m), 0.025)
                q = melt(q, limb(P, kn, ft, 0.042 * m, 0.026 * m), 0.015)
                mid = tuple((a + b) / 2 - (0.05 if i == 1 else 0) for i, (a, b) in enumerate(zip(chest, hand)))
                q = melt(q, limb(P, chest, mid, 0.04 * m, 0.031 * m), 0.02)
                q = melt(q, limb(P, mid, hand, 0.032 * m, 0.02 * m), 0.012)
            return q

        def cat(at, long, up, mane):
            # A great cat lying or sitting by her, its head up.
            a, b, c = at
            q = limb(P, (a - long * 0.45, b + 0.09, c), (a + long * 0.2, b + 0.13 + up * 0.5, c), 0.085, 0.09)
            q = melt(q, limb(P, (a + long * 0.2, b + 0.13 + up * 0.5, c), (a + long * 0.36, b + 0.23 + up, c), 0.075, 0.07), 0.03)
            q = melt(q, egg(P, (a + long * 0.44, b + 0.26 + up, c), (0.07, 0.062, 0.058)), 0.02)
            q = melt(q, egg(P, (a + long * 0.44 + 0.065, b + 0.24 + up, c), (0.035, 0.032, 0.034)), 0.012)
            if mane:
                q = melt(q, egg(P, (a + long * 0.33, b + 0.22 + up, c), (0.085, 0.12, 0.1)) + 0.008 * np.sin(yy * 110 + z * 60), 0.02)
            for e in (-1, 1):
                q = melt(q, limb(P, (a + long * 0.2, b + 0.07, c + e * 0.05), (a + long * 0.55, b + 0.035, c + e * 0.05), 0.04, 0.03), 0.02)
                q = melt(q, egg(P, (a - long * 0.42, b + 0.08, c + e * 0.05), (0.085, 0.09, 0.05)), 0.02)
            return q

        if kind == 0:
            d = np.minimum(d, cat((0.04, 0.06, 0.32), 0.42, 0.05, False))
            d = np.minimum(d, someone((-0.08, 0.16, -0.31), (0.02, 0.36, -0.31), (0.07, 0.43, -0.31), [((0.12, 0.2, -0.27), (0.02, 0.09, -0.27)), ((0.1, 0.18, -0.36), (0.0, 0.09, -0.36))], [(0.14, 0.33, -0.3), (0.12, 0.3, -0.35)]))
            d = np.minimum(d, someone((-0.24, 0.3, -0.27), (-0.18, 0.52, -0.27), (-0.13, 0.6, -0.27), [((-0.12, 0.3, -0.3), (-0.2, 0.1, -0.3)), ((-0.14, 0.3, -0.24), (-0.22, 0.1, -0.24))], [(-0.05, 0.45, -0.28), (-0.06, 0.42, -0.25)]))
            # The little figure in her lap.
            d = melt(d, egg(P, (0.17, 0.545, 0), (0.035, 0.035, 0.06)), 0.01)
            d = melt(d, limb(P, (0.16, 0.56, 0), (0.16, 0.65, 0), 0.032, 0.02), 0.01)
        elif kind == 1:
            d = np.minimum(d, someone((0.0, 0.17, 0.3), (0.1, 0.38, 0.32), (0.15, 0.47, 0.33), [((0.2, 0.22, 0.28), (0.14, 0.07, 0.28)), ((0.12, 0.1, 0.36), (-0.06, 0.08, 0.36))], [(0.29, 0.24, 0.3), (0.27, 0.2, 0.37)], 1.1))
            # The wheel he's bringing, and one in feathers behind her shoulder.
            w = np.hypot(x - 0.31, yy - 0.17)
            d = np.minimum(d, np.maximum(np.minimum(np.abs(w - 0.1) - 0.018, np.maximum(w - 0.1, np.abs(np.sin(np.arctan2(yy - 0.17, x - 0.31) * 3)) * w - 0.012)), np.abs(z - 0.33) - 0.02))
            d = np.minimum(d, someone((-0.24, 0.35, -0.24), (-0.18, 0.62, -0.25), (-0.14, 0.75, -0.25), [((-0.1, 0.36, -0.28), (-0.16, 0.12, -0.28)), ((-0.2, 0.3, -0.24), (-0.26, 0.1, -0.24))], [(-0.02, 0.6, -0.27), (-0.1, 0.5, -0.3)]))
            d = melt(d, np.maximum(np.abs(np.hypot(yy - 0.75, z + 0.25) - 0.075) - 0.045, np.abs(x + 0.17) - 0.014) + 0.006 * np.cos(np.arctan2(yy - 0.75, z + 0.25) * 14), 0.01)
            # The sheaf of corn across her knees, the torch in her hand.
            d = melt(d, limb(P, (0.2, 0.52, -0.2), (0.17, 0.52, 0.12), 0.035, 0.05) + 0.008 * np.sin(z * 130 + yy * 120), 0.01)
            d = np.minimum(d, limb(P, (0.25, 0.54, 0.2), (0.31, 0.78, 0.21), 0.014, 0.03))
            d = np.minimum(d, cat((0.02, 0.05, -0.33), 0.3, 0.0, False))
        elif kind == 2:
            for i in range(4):
                d = np.minimum(d, box((0.02 + 0.01 * (i % 2), 0.1 + i * 0.105, -0.31), (0.13 - i * 0.008, 0.045, 0.085), 0.012))
            d = np.minimum(d, egg(P, (0.03, 0.52, -0.31), (0.075, 0.075, 0.075)))
            d = np.minimum(d, someone((-0.2, 0.33, 0.27), (-0.16, 0.62, 0.27), (-0.12, 0.74, 0.27), [((-0.08, 0.32, 0.25), (-0.12, 0.08, 0.25)), ((-0.12, 0.3, 0.31), (-0.16, 0.08, 0.31))], [(-0.03, 0.55, 0.26), (-0.04, 0.52, 0.29)]))
            d = melt(d, egg(P, (-0.16, 0.7, 0.27), (0.085, 0.13, 0.08)) + 0.006 * np.sin(z * 120), 0.02)
            d = melt(d, np.maximum(egg(P, (-0.14, 0.32, 0.28), (0.12, 0.34, 0.11)) + 0.01 * np.sin(z * 100 + x * 70), 0.05 - yy), 0.02)
            # A shield, and the prow of a ship under her hand.
            q = np.hypot(yy - 0.23, (z - 0.24) * 1.2)
            d = np.minimum(d, np.maximum(q - 0.13, np.abs(x - 0.27 + 0.5 * q * q) - 0.018))
        else:
            d = np.minimum(d, cat((0.02, 0.05, -0.33), 0.46, 0.12, True))
            # The sphinx: a block of a head in its long folded cloth, broken at the cheek.
            d = np.minimum(d, box((0.0, 0.13, 0.33), (0.2, 0.09, 0.075), 0.03))
            q = egg(P, (0.07, 0.4, 0.34), (0.085, 0.115, 0.075))
            q = melt(q, np.maximum(egg(P, (0.03, 0.37, 0.34), (0.1, 0.19, 0.125)) + 0.006 * np.sin(yy * 130), 0.22 - yy), 0.02)
            d = np.minimum(d, melt(q, egg(P, (0.155, 0.39, 0.34), (0.018, 0.03, 0.016)), 0.01))
            d = melt(d, limb(P, (0.02, 0.23, 0.33), (0.02, 0.3, 0.33), 0.085, 0.09), 0.02)
        return np.maximum(d, -yy)
    return sculpt.cutdown(*sculpt.net(field, (-0.42, -0.02, -0.46), (0.46, 1.09, 0.46), 0.0125), 2100)


def custom_house_new_york():
    # The Alexander Hamilton Custom House, 1907: a rough stone foot, great columns in pairs three floors high, a deep cornice with twelve
    # seafaring nations standing on it, an attic, and a red mansard edged in green copper. Broad steps up to an arched door in the middle
    # of its front, between the continents.
    k = Kit()
    stone, base, trim = mat("ch_stone", 0xBEB9AC, 0.88), mat("ch_base", 0xAAA598, 0.92), mat("ch_trim", 0xCDC8BB, 0.86)
    marble, pane, bar, dark = mat("ch_white", 0xDAD5C9, 0.8), mat("ch_pane", 0x343B40, 0.14, 0.5), mat("ch_bar", 0x7A4C42, 0.7), mat("ch_black", 0x1C1D1E, 0.85)
    seam = mat("ch_seam", 0x6E6A60, 0.95)
    roof, copper, lead, glazing = mat("ch_tile", 0x8E5A4A, 0.85), mat("ch_copper", 0x7DA68F, 0.7), mat("ch_lead", 0x8B9092, 0.8), mat("ch_glass", 0x6E8790, 0.2, 0.4)
    ring = [(-23.6, -48.0), (36.2, -39.8), (36.2, 48.4), (-46.6, 37.0)]
    W = Walls(ring)
    IN = -1.9                                   # (How far the walls stand back behind the columns.)
    L = [W.at[i + 1] - W.at[i] for i in range(4)]
    front = [L[0] / 2 + u for u in (-30.18, -26.9, -15.3, -5.9, 5.9, 15.3, 26.9, 30.18)]
    sides = [(0, front[1:-1], [front[0], front[1], front[-2], front[-1]])]
    for i, n in ((1, 13), (2, 12), (3, 13)):
        a, b = W.at[i], W.at[i + 1]
        sides.append((i, [mix(a + 2.2, b - 2.2, j / n) for j in range(n + 1)], [a, a + 2.2, b - 2.2, b]))

    def flat(m, s0, s1, v0, v1, d):
        k.poly(m, W(s0, y(v0), d), W(s1 - 1e-6, y(v0), d), W(s1 - 1e-6, y(v1), d), W(s0, y(v1), d))

    def cross(s, half, foot, head, d):
        # A window's frame: an upright and a bar.
        k.poly(bar, *[W(s + a, y(v), d) for a, v in ((-0.07, foot), (0.07, foot), (0.07, head), (-0.07, head))])
        k.poly(bar, *[W(s + a, y(v), d) for a, v in ((-half, mix(foot, head, 0.66)), (half, mix(foot, head, 0.66)), (half, mix(foot, head, 0.66) + 0.13), (-half, mix(foot, head, 0.66) + 0.13))])

    for i, stops, ends in sides:
        # Its corners' plain piers, then bay by bay.
        for a, b in (ends[:2], ends[2:]):
            flat(base, a, b, -1.0, 6.3, 0)
            for n in range(6):
                flat(seam, a, b, 1.05 + 0.86 * n, 1.125 + 0.86 * n, 0.015)
            flat(stone, a, b, 7.0, 20.8, IN)
            flat(stone, a, b, 24.2, 28.3, -0.5)
        for j, (a, b) in enumerate(zip(stops, stops[1:])):
            m = (a + b) / 2
            door = i == 0 and j == 2
            q = lambda h, v0, v1, foot, head, d, mm, kind="square", t=None, deep=0.5, glass=pane: pierce(k, mm, W, a, b, y(v0), y(v1), m, h, y(foot), y(head), kind, deep, glass, 8, t, d)  # noqa: E731,B023
            if door:
                # The great arch, up the steps, going far in; a head on its keystone, a panel and a balcony over it.
                k.poly(base, *[W(s, y(v), 0) for s, v in ((a, -1.0), (m - 3.2, -1.0), (m - 3.2, 6.3), (a, 6.3))])
                k.poly(base, *[W(s, y(v), 0) for s, v in ((m + 3.2, -1.0), (b, -1.0), (b, 6.3), (m + 3.2, 6.3))])
                for e in (-1, 1):
                    k.poly(base, *[W(m + e * 3.2, y(v), d) for v, d in ((-1.0, 0), (6.3, 0), (7.0, IN), (-1.0, IN))])
                pierce(k, stone, W, a, b, y(2.6), y(13.0), m, 2.55, y(2.6), y(8.9), "round", 2.6, dark, 16, (trim, 0.75, 0.3), IN)
                k.box(trim, (1.0, 1.7, 0.9), (m, y(11.2), IN + 0.45), W)
                k.ball(trim, 0.48, W(m, y(12.2), IN + 0.95), (1, 1.25, 1), 10, 7)
                k.box(trim, (6.6, 1.3, 0.55), (m, y(13.0), IN + 0.25), W)
                k.box(trim, (7.2, 0.3, 1.1), (m, y(14.3), IN + 0.5), W)
                pierce(k, stone, W, a, b, y(13.0), y(16.9), m, 1.15, y(14.7), y(16.4), "square", 0.5, pane, 8, (trim, 0.3, 0.14), IN)
                q(1.05, 16.9, 20.8, 17.7, 19.7, IN, stone, t=(trim, 0.26, 0.12))
            else:
                for n in range(6):
                    v = 1.05 + 0.86 * n
                    for s0, s1 in ((a, m - 1.5), (m + 1.5, b)) if 1.6 < v < 5.2 else ((a, b),):
                        k.poly(seam, *[W(s, y(w), 0.015) for s, w in ((s0, v), (s1 - 1e-6, v), (s1 - 1e-6, v + 0.075), (s0, v + 0.075))])
                q(1.15, -1.0, 6.3, 1.9, 4.9, 0, base, t=(trim, 0.34, 0.12), deep=0.7)
                cross(m, 1.15, 1.9, 4.9, -0.62)
                q(1.2, 7.0, 13.0, 8.5, 11.5, IN, stone, t=(trim, 0.34, 0.16))
                q(1.12, 13.0, 16.9, 14.0, 16.2, IN, stone, t=(trim, 0.28, 0.12))
                q(1.05, 16.9, 20.8, 17.7, 19.7, IN, stone, t=(trim, 0.26, 0.12))
                for h, f, t in ((1.2, 8.5, 11.5), (1.12, 14.0, 16.2), (1.05, 17.7, 19.7)):
                    cross(m, h, f, t, IN - 0.42)
                # The first floor's: a sill on a rail of stone, a mask and swags over it, a gable on brackets.
                k.box(trim, (3.5, 0.9, 0.5), (m, y(7.4), IN + 0.2), W)
                k.box(trim, (3.7, 0.22, 0.75), (m, y(8.28), IN + 0.3), W)
                for e in (-1, 1):
                    k.box(trim, (0.34, 1.0, 0.5), (m + e * 1.55, y(11.5), IN + 0.25), W)
                k.box(trim, (3.9, 0.24, 0.85), (m, y(12.45), IN + 0.4), W)
                k.poly(trim, W(m - 1.75, y(12.69), IN + 0.3), W(m + 1.75, y(12.69), IN + 0.3), W(m, y(13.45), IN + 0.3))
                for e in (-1, 1):
                    c = [W(m + e * 2.0, y(12.62), IN + p) for p in (0.0, 0.85)] + [W(m, y(13.62), IN + p) for p in (0.0, 0.85)]
                    k.poly(trim, c[0], c[1], c[3], c[2])
                    k.poly(trim, W(m + e * 2.0, y(12.45), IN + 0.85), W(m + e * 2.0, y(12.62), IN + 0.85), W(m, y(13.62), IN + 0.85), W(m, y(13.38), IN + 0.85))
                k.ball(trim, 0.3, W(m, y(12.0), IN + 0.25), (1, 1.2, 1), 8, 5)
            # The attic's small windows, and what shows of the roof over them.
            pierce(k, stone, W, a, b, y(24.2), y(28.3), m, 1.1, y(25.2), y(27.3), "square", 0.45, pane, 8, (trim, 0.26, 0.14), -0.5)
            cross(m, 1.1, 25.2, 27.3, -0.88)
            if j % 2 == (0 if i == 0 else 1):
                for d0, d1 in ((-1.4, -4.6),):
                    k.box(trim, (2.3, 2.6, d0 - d1), (m, y(29.2), (d0 + d1) / 2), W)
                    k.poly(pane, *[W(m + p, y(v), d0 + 0.02) for p, v in ((-0.7, 29.7), (0.7, 29.7), (0.7, 31.2), (-0.7, 31.2))])
                    k.poly(copper, W(m - 1.35, y(31.8), d0 + 0.25), W(m + 1.35, y(31.8), d0 + 0.25), W(m, y(32.8), d0 + 0.25))
                    for e in (-1, 1):
                        k.poly(copper, W(m + e * 1.4, y(31.75), d0 + 0.3), W(m, y(32.9), d0 + 0.3), W(m, y(32.9), d1), W(m + e * 1.4, y(31.75), d1))

    # What runs all the way round: the foot's ledge, the great cornice, the attic's, the roof and its copper edge.
    every = [w for i in range(4) for w in (W.at[i],)]
    course(k, base, W, every, [(0.22, y(-1.0)), (0.22, y(0.9)), (0, y(1.05))])
    M = L[0] / 2
    round_ = [M + 3.2] + W.at[1:4] + [W.long, W.long + M - 3.2]    # (Not across the door.)
    k.grid(trim, [[W(s, y(v), d) for s in round_] for d, v in ((0, 6.2), (0.3, 6.45), (0.36, 7.0), (IN, 7.04))], False, 20)
    course(k, trim, W, every, [(IN, y(20.8)), (0.1, y(20.8)), (0.1, y(21.5)), (0.2, y(21.52)), (0.2, y(22.3)), (0.42, y(22.5)), (0.42, y(22.9)), (1.15, y(23.15)), (1.3, y(23.8)), (0.3, y(24.2)), (-0.5, y(24.22))])
    course(k, trim, W, every, [(-0.5, y(28.0)), (0.0, y(28.3)), (0.45, y(28.5)), (0.55, y(28.95)), (-0.9, y(29.2))])
    course(k, roof, W, every, [(-0.9, y(29.2)), (-1.3, y(30.2)), (-3.4, y(33.6))])
    course(k, copper, W, every, [(-3.35, y(33.3)), (-3.0, y(33.7)), (-3.2, y(34.2)), (-3.9, y(34.3)), (-4.1, y(33.9))])
    for i, L0 in enumerate(L):
        a = W.at[i]
        n = round(L0 / (1.15 if i != 2 else 2.3))
        for j in range(n):
            k.box(trim, (0.5, 0.36, 0.6), (a + L0 * (j + 0.5) / n, y(22.62), 0.72), W)
        n = round((L0 - 8) / 3.6)
        for j in range(n + 1):
            p = W(a + mix(4, L0 - 4, j / n), y(34.2), -3.5)
            k.turned(copper, [(0.24, p[1]), (0.34, p[1] + 0.35), (0.1, p[1] + 0.75), (0.02, p[1] + 1.15)], 5, (p[0], 0, p[2]), angle=60)
    k.poly(lead, *[W(s, y(33.9), -4.1) for s in every])
    c = [sum(p[q] for p in ring) / 4 for q in (0, 1)]
    k.turned(trim, [(1.0, y(33.8)), (1.0, y(35.4)), (0.94, y(35.6))], 32, (c[0], 0, c[1]), (14.5, 9.5), turn=0.0, angle=30)
    k.turned(glazing, [(0.94, y(35.6)), (0.7, y(37.4)), (0.35, y(38.4)), (0.01, y(38.7))], 32, (c[0], 0, c[1]), (14.5, 9.5), turn=0.0, angle=30)

    def column(s, d, r, sides, fine=True):
        p = W(s, 0, d)
        k.box(trim, (r * 2.6, 0.75, r * 2.6), (s, y(7.0), d), W)
        prof = [(1.28, 7.75), (1.3, 7.95), (1.08, 8.1), (1.12, 8.25), (1.0, 8.35)]
        # (Its shaft is a pile of drums, a dark seam round it between each and the next, a little slimmer toward the top.)
        prof += [(1.0, 12.2), (0.97, 14.5), (0.86, 18.9), (0.98, 19.0), (0.98, 19.12), (0.86, 19.2), (0.95, 19.7), (1.05, 20.1), (1.3, 20.42)]
        k.turned(trim, [(r * q, y(v)) for q, v in prof], sides, (p[0], 0, p[2]), angle=30)
        k.box(trim, (r * 2.75, 0.4, r * 2.75), (s, y(20.42), d), W)
        for j in range(1, 8 if fine else 4):
            v = mix(8.35, 18.9, j / 8)
            q = r * ((1.0 if v < 12.2 else mix(1.0, 0.86, (v - 12.2) / 6.7)) + 0.012)
            k.turned(seam, [(q, y(v)), (q, y(v + 0.07))], sides, (p[0], 0, p[2]), angle=30)
        for e in (-1, 1):
            for f in (-1, 1):
                k.ball(trim, r * 0.3, W(s + e * r * 1.02, y(20.2), d + f * r * 1.02), (1, 1, 1), 6, 4)
        for j in range(6 if fine else 0):
            a = TAU * j / 6
            k.ball(trim, r * 0.24, W(s + math.cos(a) * r * 0.98, y(19.65), d + math.sin(a) * r * 0.98), (1, 1.5, 1), 5, 4)

    pairs = [e * u for u in (4.75, 7.15, 14.05, 16.45, 23.4, 25.8) for e in (-1, 1)]
    for u in pairs:
        column(M + u, -0.85, 0.88, 16)
        # The nations, one over each column.
        p = W(M + u, y(24.2), 0.35)
        k.box(trim, (1.5, 0.5, 1.2), (M + u, y(24.2), 0.35), W)
        q = W(M + u, y(24.7), 9)
        n = pairs.index(u)
        sculpt.place(k, marble, "person", ("robe", "cloak", "bless", "god")[n * 7 % 4], (p[0], y(24.7), p[2]), 3.4, math.atan2(q[2] - p[2], q[0] - p[0]), 340, n % 3 == 0)
    for i in (1, 3):
        stops = next(s for n, s, _ in sides if n == i)
        for s in stops[2:-2]:
            column(s, -1.1, 0.84, 10, False)
        for s in stops[:2] + stops[-2:]:
            k.box(trim, (1.3, 13.8, 0.4), (s, y(7.0), IN + 0.15), W)
    for s in sides[2][1]:
        k.box(trim, (1.3, 13.8, 0.4), (s, y(7.0), IN + 0.15), W)
    # The shield over the middle of the front, with a figure either side of it.
    k.box(trim, (4.6, 4.4, 1.3), (M, y(28.6), -0.7), W)
    k.box(trim, (5.6, 0.5, 1.8), (M, y(33.0), -0.7), W)
    F = Frame(W(M, 0, 0), (0.9907, 0.136), (0.136, -0.9907))
    k.grid(marble, [[F(math.cos(TAU * j / 20) * 1.35 * q, y(31.0) + math.sin(TAU * j / 20) * 1.7 * q, d) for j in range(21)] for q, d in ((1.0, -0.05), (1.0, 0.35), (0.86, 0.4), (0.8, 0.22), (0.3, 0.42), (0.01, 0.45))], angle=40)
    for e in (-1, 1):
        p, q = F(e * 2.6, y(29.2), 0.2), F(e * 2.6, 0, 9)
        sculpt.place(k, marble, "person", "victory", p, 3.5, math.atan2(q[2] - p[2], q[0] - p[0]), 480, e > 0)
    # The steps, their cheeks and lamps; the four blocks with the continents.
    n = 12
    for j in range(n):
        v = 2.6 * (1 - j / n)
        k.box(trim, (13.6, v + 1.0, 0.44), (M, y(-1.0), 0.2 + (j + 0.5) * 0.44), W)
    k.box(trim, (6.4, 3.6, 4.0), (M, y(-1.0), -1.8), W)
    for e in (-1, 1):
        k.box(trim, (0.3, 2.2, 5.0), (M + e * 6.95, y(-0.4), 2.6), W, 1.0)
        p = F(e * 3.6, y(2.7), 0.6)
        k.pipe(dark, [p, (p[0], p[1] + 2.4, p[2])], [0.16, 0.08], 8)
        k.ball(mat("ch_lamp", 0xFFF0D0, 0.4, 0, 0xFFE2B0, 0.7), 0.3, (p[0], p[1] + 2.7, p[2]), (1, 1.2, 1), 10, 7)
    for kind, u in enumerate((-22.4, -9.7, 9.7, 22.4)):
        for w, v0, v1 in ((4.7, -1.0, 0.7), (4.2, 0.7, 3.4), (4.75, 3.4, 3.8)):
            k.box(trim, (w, v1 - v0, w), (M + u, y(v0), 2.7), W)
        a = F(u, 0, 4.86)
        G = Frame(a, (0.9907, 0.136), (0.136, -0.9907))
        k.grid(trim, [[G(math.cos(TAU * j / 14) * 0.95 * q, y(2.05) + math.sin(TAU * j / 14) * 0.8 * q, d) for j in range(15)] for q, d in ((1.0, -0.1), (1.0, 0.06), (0.8, 0.1), (0.7, -0.02), (0.01, 0.1))], angle=40)
        p = F(u, y(3.8), 2.75)
        put(k, marble, continent(kind), p, 4.15, math.atan2(-0.9907, 0.136), 55)
    return k.node("custom-house-new-york", 6.0, 0.5, 12, broad=True)

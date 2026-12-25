"""The gold figures on Grand Central's ceiling, drawn here (not copied from the painting there): each a handful of lines, got from
the outline of a shape made of rounded limbs, with a few strokes put in by hand. figures() gives [ ( where along, where across,
its lines [ [ ( along, across ) ] ], its bright stars ) ], in metres on the vault laid flat, its crown at across 0.
"""
import math
import random

import numpy as np

import sculpt
from sculpt import egg, limb, melt


def outline(field, low, high, cell=0.008, least=0.12):
    """The lines round where field( u, v ) is below nought: marching squares, joined up, then thinned."""
    us, vs = np.arange(low[0], high[0] + cell, cell), np.arange(low[1], high[1] + cell, cell)
    U, V = np.meshgrid(us, vs, indexing="ij")
    D = field(U, V)
    links = {}

    def cut(i, j, a, b):
        (i0, j0), (i1, j1) = (i + a[0], j + a[1]), (i + b[0], j + b[1])
        p, q = D[i0, j0], D[i1, j1]
        t = p / (p - q)
        return (min((i0, j0), (i1, j1)), max((i0, j0), (i1, j1))), (us[i0] + (us[i1] - us[i0]) * t, vs[j0] + (vs[j1] - vs[j0]) * t)
    spots = {}
    inside = D < 0
    mixed = np.argwhere((inside[:-1, :-1].astype(int) + inside[1:, :-1] + inside[1:, 1:] + inside[:-1, 1:]) % 4 != 0)
    ring = ((0, 0), (1, 0), (1, 1), (0, 1))
    for i, j in mixed:
        ends = []
        for n in range(4):
            a, b = ring[n], ring[(n + 1) % 4]
            if inside[i + a[0], j + a[1]] != inside[i + b[0], j + b[1]]:
                key, at = cut(i, j, a, b)
                spots[key] = at
                ends.append(key)
        for a, b in zip(ends[::2], ends[1::2]):
            links.setdefault(a, []).append(b)
            links.setdefault(b, []).append(a)
    lines, seen = [], set()
    for start in links:
        if start in seen:
            continue
        line, at = [start], start
        seen.add(start)
        while True:
            on = [q for q in links[at] if q not in seen]
            if not on:
                break
            at = on[0]
            seen.add(at)
            line.append(at)
        pts = [spots[q] for q in line]
        if len(pts) > 5 and math.dist(pts[0], pts[-1]) < cell * 3:
            pts.append(pts[0])
        if sum(math.dist(a, b) for a, b in zip(pts, pts[1:])) > least:
            lines.append(thin(pts, cell * 0.42))
    return lines


def thin(pts, off):
    """A line with the points it can do without left out."""
    if len(pts) > 3 and math.dist(pts[0], pts[-1]) < 1e-9:
        m = len(pts) // 2
        return thin(pts[:m + 1], off)[:-1] + thin(pts[m:], off)
    if len(pts) < 3:
        return pts
    (ax, ay), (bx, by) = pts[0], pts[-1]
    long = math.hypot(bx - ax, by - ay) or 1e-9
    far, at = max((abs((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / long, i) for i, (x, y) in enumerate(pts))
    return [pts[0], pts[-1]] if far < off else thin(pts[:at + 1], off)[:-1] + thin(pts[at:], off)


def bend(*pts, n=4):
    """A smooth line through points."""
    p = [pts[0], *pts, pts[-1]]
    out = []
    for i in range(1, len(p) - 2):
        a, b, c, d = p[i - 1:i + 3]
        for j in range(n):
            t = j / n
            out.append(tuple(0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3) for k in (0, 1)))
    return out + [pts[-1]]


def seen(field, front=True, deep=0.45, n=46):
    """How a sculpted body (sculpt.py) is seen from its front, or its side: its nearest wall anywhere along the look."""
    ways, field = np.linspace(-deep, deep, n), field[0]

    def flat(U, V):
        out = np.full(U.shape, 9.0)
        for q in ways:
            Q = np.full(U.shape, q)
            out = np.minimum(out, field(np.stack((Q, V, U) if front else (U, V, Q), axis=-1)))
        return out
    return flat


def hunter():
    pose = {"strong": 1.1, "chest": (0, 0.73, 0.01), "neck": (0, 0.835, 0.01), "head": (0.0, 0.925, 0.0),
            "arm_r": ((0, 0.80, 0.12), (0, 0.90, 0.24), (0, 1.04, 0.19)), "arm_l": ((0, 0.80, -0.12), (0, 0.71, -0.24), (0, 0.78, -0.37)),
            "leg_l": ((0, 0.50, -0.05), (0, 0.30, -0.15), (0, 0.08, -0.13)), "leg_r": ((0, 0.50, 0.05), (0, 0.28, 0.11), (0, 0.05, 0.19))}
    lines = outline(seen(sculpt.body(pose)), (-0.5, -0.05), (0.5, 1.2))
    # His club, a lion's skin over the other arm, a belt of three stars and what hangs from it.
    lines += [bend((0.17, 1.02), (0.13, 1.14), (0.05, 1.30), (-0.03, 1.36), (-0.06, 1.30), (0.02, 1.18), (0.12, 1.05), (0.19, 0.99))]
    lines += [bend((-0.36, 0.83), (-0.44, 0.76), (-0.41, 0.64), (-0.46, 0.54), (-0.40, 0.44), (-0.36, 0.52), (-0.33, 0.42), (-0.30, 0.55), (-0.27, 0.68), (-0.33, 0.75))]
    lines += [bend((-0.075, 0.56), (0.0, 0.535), (0.085, 0.56)), bend((-0.075, 0.535), (0.0, 0.51), (0.085, 0.535)), bend((0.02, 0.51), (0.05, 0.42), (0.04, 0.33))]
    lines += [bend((-0.09, 0.48), (-0.12, 0.38), (-0.06, 0.36), (-0.02, 0.41), (0.03, 0.36), (0.09, 0.40), (0.12, 0.38), (0.08, 0.48))]
    return lines, [(-0.05, 0.548), (0.0, 0.53), (0.055, 0.548), (0.12, 0.80), (-0.12, 0.80), (0.19, 0.05), (-0.13, 0.08), (0.0, 0.94)]


def twins():
    lines, stars = [], []
    for e in (-1, 1):
        pose = {"chest": (0, 0.73, 0), "leg_l": ((0, 0.50, -0.046), (0, 0.28, -0.07), (0, 0.05, -0.08)), "leg_r": ((0, 0.50, 0.048), (0, 0.27, 0.07), (0, 0.05, 0.09)),
                "arm_l" if e > 0 else "arm_r": ((0, 0.80, -e * 0.115), (0, 0.735, -e * 0.21), (0, 0.79, -e * 0.30)), "arm_r" if e > 0 else "arm_l": ((0, 0.80, e * 0.115), (0, 0.64, e * 0.20), (0, 0.52 if e > 0 else 0.62, e * 0.24))}
        lines += [[(u + e * 0.215, v) for u, v in line] for line in outline(seen(sculpt.body(pose)), (-0.36, -0.05), (0.36, 1.1))]
        lines += [[(u + e * 0.215, v) for u, v in line] for line in (bend((-0.08, 0.50), (-0.11, 0.40), (-0.03, 0.36), (0.03, 0.40), (0.10, 0.37), (0.085, 0.50)), bend((-0.07, 0.555), (0, 0.535), (0.075, 0.555)))]
        stars += [(e * 0.215, 0.94), (e * 0.215, 0.62), (e * 0.29, 0.28)]
    # One with a lyre, one with a sickle.
    lines += [bend((0.42, 0.52), (0.40, 0.66), (0.47, 0.74)), bend((0.50, 0.52), (0.56, 0.62), (0.51, 0.74)), [(0.42, 0.52), (0.50, 0.52)], [(0.44, 0.70), (0.53, 0.70)], [(0.46, 0.53), (0.47, 0.70)], [(0.48, 0.53), (0.50, 0.70)]]
    lines += [bend((-0.46, 0.58), (-0.47, 0.72), (-0.55, 0.80), (-0.64, 0.76), (-0.67, 0.68)), bend((-0.44, 0.58), (-0.44, 0.73), (-0.53, 0.84), (-0.64, 0.80), (-0.67, 0.68))]
    return lines, stars


def winged_horse():
    lines = outline(seen(sculpt.beast({"rear": 0.75}), False, 0.17, 30), (-0.62, -0.02), (0.56, 1.25))
    for row, (long, n) in enumerate(((0.62, 8), (0.42, 6))):
        for i in range(n):
            a = 2.75 - i * (0.92 if row == 0 else 0.9) / n
            r = long * (1 - 0.055 * i)
            x0, y0 = -0.02 + i * 0.016, 0.80 + i * 0.012
            tip = (x0 + math.cos(a) * r, y0 + math.sin(a) * r)
            side = (math.sin(a) * 0.035, -math.cos(a) * 0.035)
            lines.append(bend((x0, y0), (x0 + math.cos(a) * r * 0.6 + side[0], y0 + math.sin(a) * r * 0.6 + side[1]), tip, (x0 + math.cos(a) * r * 0.62 - side[0], y0 + math.sin(a) * r * 0.62 - side[1])))
    return lines, [(0.0, 0.80), (-0.24, 0.52), (0.22, 1.13), (0.12, 0.62), (0.36, 1.02), (-0.5, 1.02)]


def plain(field):
    """A flat shape's field from pieces worked out in space, all at depth 0."""
    return lambda U, V: field(np.stack((U, V, np.zeros(U.shape)), axis=-1))


def bull():
    def field(P):
        d = melt(limb(P, (-0.30, 0.48, 0), (0.12, 0.52, 0), 0.155, 0.185), egg(P, (0.13, 0.63, 0), (0.16, 0.14, 1)), 0.05)
        d = melt(d, limb(P, (0.20, 0.58, 0), (0.36, 0.50, 0), 0.13, 0.095), 0.04)
        d = melt(d, limb(P, (0.36, 0.50, 0), (0.45, 0.31, 0), 0.082, 0.048), 0.03)
        for a, b, c, e in (((0.12, 0.42), (0.32, 0.27), (0.24, 0.12), (0.27, 0.08)), ((0.08, 0.40), (0.10, 0.20), (0.06, 0.03), (0.10, 0.0)), ((-0.36, 0.42), (-0.32, 0.23), (-0.43, 0.12), (-0.41, 0.0)), ((-0.32, 0.42), (-0.22, 0.24), (-0.29, 0.13), (-0.25, 0.02))):
            d = melt(d, limb(P, (*a, 0), (*b, 0), 0.085, 0.042), 0.03)
            d = melt(d, limb(P, (*b, 0), (*c, 0), 0.040, 0.026), 0.012)
            d = melt(d, limb(P, (*c, 0), (*e, 0), 0.030, 0.034), 0.01)
        d = melt(d, limb(P, (0.33, 0.60, 0), (0.27, 0.62, 0), 0.022, 0.012), 0.01)
        return d
    lines = outline(plain(field), (-0.65, -0.06), (0.6, 0.9))
    lines += [bend((0.36, 0.60), (0.44, 0.68), (0.54, 0.66), (0.60, 0.76), (0.56, 0.70), (0.52, 0.61), (0.44, 0.60), (0.40, 0.56)), bend((0.34, 0.60), (0.36, 0.72), (0.45, 0.78), (0.46, 0.89), (0.42, 0.80), (0.31, 0.75), (0.29, 0.62))]
    lines += [bend((-0.45, 0.52), (-0.58, 0.56), (-0.62, 0.72), (-0.54, 0.80), (-0.50, 0.74), (-0.56, 0.70), (-0.54, 0.58), (-0.44, 0.56)), bend((0.38, 0.47), (0.40, 0.485), (0.42, 0.47), (0.40, 0.455), (0.38, 0.47)), bend((0.47, 0.30), (0.455, 0.285), (0.46, 0.27))]
    lines += [bend((0.17, 0.74), (0.22, 0.63), (0.18, 0.50), (0.22, 0.42)), bend((0.24, 0.70), (0.28, 0.60), (0.25, 0.49)), bend((-0.33, 0.60), (-0.27, 0.48), (-0.33, 0.36))]
    return lines, [(0.40, 0.47), (0.60, 0.76), (0.46, 0.89), (0.13, 0.66), (-0.02, 0.70), (-0.05, 0.74), (0.01, 0.75), (-0.40, 0.5)]


def ram():
    def field(P):
        d = melt(egg(P, (-0.05, 0.48, 0), (0.33, 0.20, 1)), egg(P, (0.20, 0.55, 0), (0.15, 0.17, 1)), 0.04)
        d = np.minimum(d + 0.014 * np.sin(np.arctan2(P[..., 1] - 0.5, P[..., 0]) * 26), d + 0.02)
        d = melt(d, limb(P, (0.29, 0.66, 0), (0.45, 0.55, 0), 0.075, 0.04), 0.02)
        for a, b, c in (((0.18, 0.38), (0.21, 0.20), (0.18, 0.02)), ((0.10, 0.36), (0.08, 0.19), (0.10, 0.02)), ((-0.22, 0.38), (-0.18, 0.21), (-0.26, 0.02)), ((-0.28, 0.40), (-0.31, 0.22), (-0.37, 0.05))):
            d = melt(d, limb(P, (*a, 0), (*b, 0), 0.055, 0.028), 0.015)
            d = melt(d, limb(P, (*b, 0), (*c, 0), 0.024, 0.024), 0.008)
        return melt(d, limb(P, (-0.36, 0.56, 0), (-0.45, 0.50, 0), 0.035, 0.03), 0.015)
    lines = outline(plain(field), (-0.6, -0.06), (0.6, 0.9))
    for wide in (0.0, 0.028):
        lines.append(bend(*[(0.27 + math.cos(a) * (0.16 - 0.021 * a - wide), 0.66 + math.sin(a) * (0.16 - 0.021 * a - wide)) for a in [0.1 + i * 0.55 for i in range(11)]], n=2))
    for x, z in ((-0.2, 0.52), (-0.08, 0.58), (0.05, 0.50), (-0.12, 0.42), (0.02, 0.40), (0.14, 0.56), (-0.26, 0.44)):
        lines.append(bend((x - 0.035, z), (x, z + 0.035), (x + 0.03, z), (x + 0.005, z - 0.014)))
    return lines, [(0.40, 0.60), (0.27, 0.80), (0.27, 0.66), (-0.30, 0.55), (0.18, 0.05)]


def crab():
    def field(P):
        d = egg(P, (0, 0, 0), (0.27, 0.20, 1))
        for e in (-1, 1):
            for i, (a, b, c) in enumerate((((0.20, -0.08), (0.38, -0.16), (0.42, -0.34)), ((0.23, -0.02), (0.44, -0.04), (0.53, -0.20)), ((0.24, 0.04), (0.45, 0.08), (0.58, -0.02)), ((0.14, -0.13), (0.27, -0.26), (0.26, -0.42)))):
                d = melt(d, limb(P, (e * a[0], a[1], 0), (e * b[0], b[1], 0), 0.03, 0.022), 0.012)
                d = melt(d, limb(P, (e * b[0], b[1], 0), (e * c[0], c[1], 0), 0.022, 0.005), 0.008)
            d = melt(d, limb(P, (e * 0.19, 0.13, 0), (e * 0.36, 0.24, 0), 0.036, 0.036), 0.015)
            d = melt(d, limb(P, (e * 0.36, 0.24, 0), (e * 0.30, 0.38, 0), 0.036, 0.075), 0.015)
            d = melt(d, limb(P, (e * 0.31, 0.42, 0), (e * 0.19, 0.55, 0), 0.05, 0.008), 0.012)
            d = np.minimum(d, limb(P, (e * 0.27, 0.40, 0), (e * 0.13, 0.46, 0), 0.028, 0.006))
        return d
    lines = outline(plain(field), (-0.65, -0.5), (0.65, 0.65))
    lines += [bend((-0.17, 0.03), (-0.10, 0.09), (0, 0.06), (0.10, 0.09), (0.17, 0.03)), bend((-0.13, -0.07), (0, -0.03), (0.13, -0.07)), bend((0, 0.05), (0.01, -0.05), (0, -0.14))]
    for e in (-1, 1):
        lines.append(bend((e * 0.06, 0.19), (e * 0.065, 0.24), (e * 0.09, 0.25), (e * 0.085, 0.185)))
    return lines, [(0.0, 0.0), (0.13, 0.05), (-0.13, 0.05), (0.31, 0.38), (-0.31, 0.38)]


def fishes():
    lines, stars = [], []
    for (x, z), a in (((-0.42, 0.22), 0.5), ((0.40, -0.16), -2.2)):
        def field(P):
            d = egg(P, (0, 0, 0), (0.25, 0.095, 1))
            for e in (-1, 1):
                d = melt(d, limb(P, (-0.22, 0, 0), (-0.36, e * 0.085, 0), 0.026, 0.012), 0.02)
            d = melt(d, limb(P, (0.02, 0.08, 0), (-0.09, 0.15, 0), 0.03, 0.008), 0.015)
            return melt(d, limb(P, (0.02, -0.08, 0), (-0.06, -0.13, 0), 0.025, 0.008), 0.012)
        own = outline(plain(field), (-0.45, -0.25), (0.35, 0.25))
        own += [bend((0.13, 0.075), (0.105, 0.0), (0.13, -0.075)), bend((0.185, 0.02), (0.195, 0.032), (0.207, 0.02), (0.195, 0.008), (0.185, 0.02))]
        for i in range(4):
            own += [bend((0.05 - i * 0.06, 0.055), (0.03 - i * 0.06, 0.02), (0.05 - i * 0.06, 0.0)), bend((0.05 - i * 0.06, 0.0), (0.03 - i * 0.06, -0.025), (0.05 - i * 0.06, -0.055))]
        c, s = math.cos(a), math.sin(a)
        lines += [[(x + u * c - v * s, z + u * s + v * c) for u, v in line] for line in own]
        stars += [(x + u * c, z + u * s) for u in (0.2, -0.05, -0.3)]
    tail = [(-0.42 - 0.34 * math.cos(0.5), 0.22 - 0.34 * math.sin(0.5)), (0.40 - 0.34 * math.cos(-2.2), -0.16 - 0.34 * math.sin(-2.2))]
    for e in (0.0, 0.03):
        lines.append(bend(tail[0], (-0.80, -0.12 + e), (-0.52, -0.42 + e), (-0.20, -0.34 + e), (0.04, -0.46 + e), (0.30, -0.36 + e), (0.55, 0.02 + e), (0.66, 0.22 + e), tail[1]))
    return lines, stars


def water_bearer():
    pose = {"chest": (0, 0.72, 0.03), "neck": (0, 0.825, 0.045), "head": (0, 0.91, 0.07), "hips": (0, 0.52, 0.0),
            "arm_r": ((0, 0.79, 0.14), (0, 0.74, 0.27), (0, 0.84, 0.35)), "arm_l": ((0, 0.80, -0.09), (0, 0.72, -0.19), (0, 0.60, -0.12)),
            "leg_l": ((0, 0.50, -0.05), (0, 0.30, -0.12), (0, 0.07, -0.22)), "leg_r": ((0, 0.50, 0.05), (0, 0.29, 0.10), (0, 0.05, 0.06))}
    lines = outline(seen(sculpt.body(pose)), (-0.5, -0.05), (0.6, 1.1))
    jar = [(0.22, 0.86), (0.27, 0.98), (0.38, 1.02), (0.47, 0.95), (0.52, 0.90), (0.55, 0.93), (0.60, 0.86), (0.55, 0.81), (0.51, 0.84), (0.44, 0.80), (0.33, 0.79), (0.22, 0.86)]
    lines += [bend(*jar), bend((0.27, 0.98), (0.33, 0.90), (0.33, 0.79)), bend((-0.08, 0.50), (-0.14, 0.38), (-0.05, 0.36), (0.02, 0.40), (0.09, 0.36), (0.09, 0.50))]
    for i in range(4):
        e = i * 0.035
        lines.append(bend((0.57 + e * 0.6, 0.83 + e * 0.5), (0.66 + e, 0.66), (0.60 + e * 1.4, 0.48), (0.68 + e * 1.6, 0.30), (0.62 + e * 2, 0.12), (0.72 + e * 2.4, -0.02)))
    return lines, [(0.38, 0.92), (0.14, 0.79), (-0.09, 0.80), (0.07, 0.93), (0.68, 0.30), (0.10, 0.29)]


def triangle():
    lines = [[(-0.5, -0.35), (0.55, -0.2), (-0.05, 0.5), (-0.5, -0.35)], [(-0.36, -0.25), (0.37, -0.14), (-0.05, 0.33), (-0.36, -0.25)]]
    return lines, [(-0.5, -0.35), (0.55, -0.2), (-0.05, 0.5)]


def figures():
    """Laid out along the vault: along (m, + east), across (m, + to the north), its size, how far it's turned."""
    out = []
    for draw, along, across, size, turn, low in ((water_bearer, -31.5, -3.5, 11.0, 0.12, 0.5), (fishes, -22.5, 8.0, 8.4, 0.15, 0.0), (winged_horse, -17.0, -6.8, 11.0, 0.10, 0.62), (ram, -7.6, 4.2, 9.0, 0.10, 0.4),
                                                 (triangle, -3.5, 11.3, 3.2, 0.2, 0.0), (bull, 2.6, -5.0, 11.0, -0.12, 0.4), (hunter, 11.8, 3.8, 10.2, 0.16, 0.62), (twins, 22.0, -5.2, 11.0, -0.1, 0.5), (crab, 31.0, 6.4, 8.0, 0.25, 0.0)):
        lines, stars = draw()
        c, s = math.cos(turn), math.sin(turn)
        put = lambda p: (along + (p[0] * c - (p[1] - low) * s) * size, across + (p[0] * s + (p[1] - low) * c) * size)  # noqa: E731, B023
        out.append((draw.__name__, [[put(p) for p in line] for line in lines], [put(p) for p in stars]))
    return out


def sky(half=36.5, reach=14.0, n=520):
    """The small stars between them: ( along, across, how big )."""
    rnd = random.Random(1913)
    return [(rnd.uniform(-half, half), rnd.triangular(-reach, reach, 0), rnd.choice((0.055, 0.07, 0.07, 0.1))) for _ in range(n)]

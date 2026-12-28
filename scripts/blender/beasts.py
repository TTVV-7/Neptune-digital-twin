"""Animals as sculptors make them, for statues.py: a lion on its feet and one lying, sculpted ( sculpt.py ) from photos
looked at only (Munich's two at the Feldherrnhalle); and any of the game's own animals held still in bronze.
Each looks along +z, its feet on y 0, a lion's back 1 high."""
import math

import numpy as np
from sculpt import egg, limb, melt


def cut(a, b, k):
    return -melt(-a, b, k)


def face(Q):
    """A lion's face, along +z, x folded: brow, sockets, a broad straight nose, the muzzle's two pads, chin."""
    d = egg(Q, (0, 0.0, -0.05), (0.150, 0.155, 0.17))
    d = melt(d, limb(Q, (0.040, 0.080, 0.095), (0.045, 0.105, 0.0), 0.040, 0.055), 0.03)
    d = melt(d, limb(Q, (0.040, 0.055, 0.135), (0.112, 0.062, 0.070), 0.024, 0.020), 0.02)
    d = melt(d, egg(Q, (0.092, -0.035, 0.065), (0.050, 0.065, 0.075)), 0.03)
    d = melt(d, limb(Q, (0, 0.066, 0.120), (0, -0.012, 0.215), 0.038, 0.042), 0.02)
    d = melt(d, egg(Q, (0, -0.070, 0.085), (0.098, 0.090, 0.115)), 0.02)
    d = cut(d, egg(Q, (0.078, 0.020, 0.150), (0.036, 0.020, 0.040)), 0.008)
    d = np.minimum(d, egg(Q, (0.074, 0.018, 0.112), (0.026, 0.016, 0.026)))
    d = melt(d, egg(Q, (0.042, -0.065, 0.170), (0.052, 0.045, 0.066)), 0.012)
    d = melt(d, egg(Q, (0, -0.012, 0.236), (0.040, 0.020, 0.024)), 0.008)
    d = cut(d, limb(Q, (0.0, -0.105, 0.225), (0.085, -0.122, 0.13), 0.008, 0.006), 0.006)
    d = melt(d, egg(Q, (0, -0.140, 0.130), (0.064, 0.044, 0.078)), 0.012)
    ear = np.maximum(egg(Q, (0.150, 0.118, -0.030), (0.040, 0.046, 0.034)), -egg(Q, (0.155, 0.118, 0.002), (0.026, 0.030, 0.022)))
    return np.minimum(d, ear)


def paw(P, at, k=1.0):
    x, y, z = at
    d = egg(P, (x, y + 0.055, z + 0.03), (0.078 * k, 0.062, 0.115))
    for i in range(4):
        u = (i - 1.5) * 0.040 * k
        d = melt(d, egg(P, (x + u, y + 0.036, z + 0.125 - 10 * u * u), (0.024 * k, 0.036, 0.042)), 0.008)
    return d


def lion(lies=False):
    at, big, turn, nod = np.array((0.0, 1.0, 0.70)), 1.36, 0.24, 0.06
    if lies:
        at = np.array((0.0, 0.86, 0.60))
    rng = np.random.default_rng(4)
    locks = []
    # The mane: rings of locks round the face, falling back over the neck and down over the breast.
    for ring, (back, out, long, thick) in enumerate(((0.07, 0.225, 0.17, 0.042), (-0.03, 0.31, 0.26, 0.052), (-0.15, 0.355, 0.32, 0.058), (-0.28, 0.35, 0.34, 0.058), (-0.42, 0.31, 0.30, 0.052))):
        n = 13 + ring
        for i in range(n):
            a = (i + 0.5 * (ring % 2)) / n * 2 * math.pi
            s, c = math.sin(a), math.cos(a)
            under = max(0.0, -c)
            root = at + np.array((s * out * 0.86, c * out * 0.86 - 0.05 * ring - 0.02, back + 0.02))
            fall = np.array((s * 0.10, -1.0 + 0.55 * max(0.0, c), -0.55 + 0.35 * under)) + rng.uniform(-0.18, 0.18, 3)
            tip = root + fall / np.linalg.norm(fall) * long * (1 + 0.35 * under) * rng.uniform(0.85, 1.15)
            mid = (root + tip) / 2 + np.array((s * 0.05, 0.05 * c, 0.02 + 0.03 * under))
            locks.append((root, mid, tip, thick))

    for i in range(14):
        a, h = (i % 7 - 3) / 3, i // 7
        root = np.array((a * 0.21, at[1] - 0.30 - 0.14 * h, 0.60 - 0.16 * a * a - 0.05 * h))
        tip = root + np.array((a * 0.03 + rng.uniform(-0.03, 0.03), -0.24, -0.09))
        locks.append((root, (root + tip) / 2 + (0, 0, 0.03), tip, 0.056))

    def field(P):
        x, y, z = P[..., 0], P[..., 1], P[..., 2]
        F = P.copy()
        F[..., 0] = np.abs(x)
        if lies:
            d = limb(P, (0, 0.40, 0.20), (0, 0.36, -0.62), 0.27, 0.225)
            d = melt(d, egg(F, (0.17, 0.28, -0.66), (0.155, 0.27, 0.30)), 0.05)
            d = melt(d, egg(F, (0.17, 0.36, 0.26), (0.12, 0.24, 0.18)), 0.06)
            d = melt(d, limb(F, (0.27, 0.10, -0.80), (0.30, 0.075, -0.36), 0.085, 0.065), 0.03)
            d = np.minimum(d, paw(F, (0.31, 0.0, -0.32)))
            d = melt(d, limb(F, (0.22, 0.30, 0.22), (0.25, 0.10, 0.34), 0.105, 0.085), 0.04)
            d = melt(d, limb(F, (0.25, 0.09, 0.32), (0.24, 0.075, 0.78), 0.085, 0.064), 0.03)
            d = np.minimum(d, paw(F, (0.24, 0.0, 0.80), 1.1))
            tail = [(0, 0.34, -0.86), (0.14, 0.12, -1.0), (0.36, 0.06, -0.84), (0.44, 0.05, -0.56)]
        else:
            d = melt(limb(P, (0, 0.67, 0.18), (0, 0.67, -0.10), 0.275, 0.262), limb(P, (0, 0.70, -0.10), (0, 0.765, -0.48), 0.235, 0.185), 0.06)                               # barrel, tucked up toward the loin
            d = melt(d, egg(P, (0, 0.66, 0.24), (0.235, 0.33, 0.27)), 0.06)
            d = melt(d, egg(F, (0.105, 0.73, -0.57), (0.125, 0.235, 0.215)), 0.035)                       # haunches
            d = melt(d, limb(P, (0, 0.93, 0.15), (0, 0.90, -0.60), 0.045, 0.04), 0.06)                  # the spine
            for i in range(4):
                d = cut(d, limb(F, (0.275, 0.80, 0.0 - 0.085 * i), (0.26, 0.52, 0.06 - 0.085 * i), 0.008, 0.008), 0.03)
            # Legs: (shoulder, elbow, wrist, paw), one of each pair forward.
            for e, s in ((-1, 0.30), (1, -0.04)):
                a, b, c = (e * 0.155, 0.70, 0.28), (e * 0.185, 0.45, 0.22 + s * 0.45), (e * 0.175, 0.13, 0.27 + s)
                d = melt(d, egg(P, (e * 0.175, 0.64, 0.25), (0.115, 0.25, 0.150)), 0.025)
                d = melt(d, limb(P, a, b, 0.125, 0.098), 0.04)
                d = melt(d, limb(P, b, c, 0.095, 0.062), 0.03)
                d = melt(d, paw(P, (c[0], 0.0, c[2] + 0.02), 1.1), 0.02)
            for e, s in ((-1, -0.13), (1, 0.20)):
                hip, knee, hock, foot = (e * 0.14, 0.68, -0.56), (e * 0.175, 0.44, -0.44 + s * 0.6), (e * 0.165, 0.27, -0.70 + s), (e * 0.165, 0.07, -0.62 + s)
                d = melt(d, limb(P, hip, knee, 0.165, 0.098), 0.05)
                d = melt(d, limb(P, knee, hock, 0.092, 0.052), 0.03)
                d = melt(d, limb(P, hock, foot, 0.054, 0.052), 0.015)
                d = melt(d, paw(P, (foot[0], 0.0, foot[2] + 0.02)), 0.02)
            tail = [(0, 0.86, -0.78), (0.02, 0.60, -0.97), (0.03, 0.28, -0.99), (0.08, 0.07, -0.84), (0.10, 0.07, -0.62)]
        for i in range(len(tail) - 1):
            d = melt(d, limb(P, tail[i], tail[i + 1], 0.040 - 0.004 * i, 0.036 - 0.004 * i), 0.02)
        d = melt(d, limb(P, tail[-2], tail[-1], 0.034, 0.055), 0.02)
        # What the mane lies on: neck and breast.
        chest = (0, 0.55, 0.40) if not lies else (0, 0.42, 0.42)
        m = melt(limb(P, tuple(at + (0, -0.03, -0.10)), (0, 0.74 if not lies else 0.55, 0.20), 0.265, 0.27), egg(P, chest, (0.205, 0.26, 0.20)), 0.08)
        for root, mid, tip, thick in locks:
            if lies and tip[1] < 0.10:
                continue
            m = melt(m, limb(P, root, mid, thick * 0.9, thick), 0.012)
            m = melt(m, limb(P, mid, tip, thick, thick * 0.35), 0.010)
        d = melt(d, m, 0.02)
        q = (P - at - np.array((0, 0, 0.02))) / big
        c, s = math.cos(turn), math.sin(turn)
        q = np.stack([q[..., 0] * c - q[..., 2] * s, q[..., 1], q[..., 0] * s + q[..., 2] * c], -1)
        c, s = math.cos(nod), math.sin(nod)
        q = np.stack([np.abs(q[..., 0]), q[..., 1] * c + q[..., 2] * s, q[..., 2] * c - q[..., 1] * s], -1)
        d = cut(d, egg(q, (0, -0.02, 0.17), (0.155, 0.185, 0.12)) * big, 0.02)
        return np.minimum(d, face(q) * big)
    return field, (-0.56, -0.03, -1.12), (0.56, 1.45, 1.14)

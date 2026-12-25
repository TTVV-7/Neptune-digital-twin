"""Midtown Manhattan's most famous fronts for City Drive (new-york.py makes them): the Public Library with its two lions, Grand
Central's front with its clock, St Patrick's Cathedral.

Each is on its mapped outline, its heights and details from photos anyone may look at (metres, y up, +x along the heading it's
given in src/drive-app/city/icon-places.js, +z to the right of that).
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
from new_york_round import pierce  # noqa: E402
from new_york_waterside import corinthian, eagle, flown, railing  # noqa: E402
from paris import disc, facing, statue, temple_front  # noqa: E402
from rome import letters  # noqa: E402

g = GROUND


def y(v):
    return g + v


def flat(k, m, F, s0, s1, v0, v1, d=0.0):
    k.poly(m, F(s0, y(v0), d), F(s1, y(v0), d), F(s1, y(v1), d), F(s0, y(v1), d))


def aside(F, s, d=0.0):
    """The same wall's frame, its middle moved along it and out from it."""
    x, _, z = F(s, 0, d)
    return Frame((x, 0, z), F.t, F.n)


def entablature(k, m, F, s0, s1, v0, v1, d=0.0, proud=1.0, teeth=0.0, ends=True):
    """What a row of columns carries: a beam in two steps, a plain band, a cornice standing out over them, blocks under it."""
    h = v1 - v0
    Y = lambda q: y(v0 + h * q)  # noqa: E731
    k.cornice(m, F, s0, s1, [(0, Y(0)), (d, Y(0)), (d, Y(0.16)), (d + 0.08, Y(0.17)), (d + 0.08, Y(0.31)), (d + 0.2, Y(0.33)), (d + 0.2, Y(0.37)), (d, Y(0.39)), (d, Y(0.68)), (d + 0.18, Y(0.72)), (d + 0.24, Y(0.8)), (d + proud * 0.86, Y(0.83)), (d + proud * 0.9, Y(0.92)), (d + proud, Y(1.0)), (0, Y(1.02))], ends)
    if teeth:
        n = max(1, round((s1 - s0) / teeth))
        for i in range(n):
            k.box(m, ((s1 - s0) / n * 0.5, h * 0.075, proud * 0.5), (s0 + (s1 - s0) * (i + 0.5) / n, Y(0.75), d + 0.2 + proud * 0.25), F)


def lying_lion():
    """The lion on its block: lying, forelegs out before it, head up, a heavy mane. 1 long, looking along +x."""
    def field(P):
        x, yy, z = P[..., 0], P[..., 1], P[..., 2]
        melt, limb, egg = sculpt.melt, sculpt.limb, sculpt.egg
        d = limb(P, (-0.33, 0.185, 0), (0.08, 0.235, 0), 0.118, 0.135)
        for e in (-1, 1):
            # The haunch, its folded leg and foot; the shoulder, the foreleg stretched out and its paw.
            d = melt(d, egg(P, (-0.315, 0.175, e * 0.085), (0.145, 0.15, 0.075)), 0.03)
            d = melt(d, limb(P, (-0.24, 0.07, e * 0.13), (-0.10, 0.045, e * 0.135), 0.05, 0.042), 0.025)
            d = melt(d, egg(P, (-0.075, 0.035, e * 0.135), (0.055, 0.036, 0.042)), 0.01)
            d = melt(d, egg(P, (0.11, 0.18, e * 0.09), (0.09, 0.14, 0.06)), 0.03)
            d = melt(d, limb(P, (0.10, 0.09, e * 0.105), (0.40, 0.05, e * 0.10), 0.058, 0.042), 0.025)
            d = melt(d, egg(P, (0.44, 0.042, e * 0.10), (0.062, 0.044, 0.05)), 0.012)
            for i in (-1, 0, 1):
                d = np.maximum(d, 0.006 - np.maximum(np.abs(z - e * 0.10 - i * 0.026 - 0.013) - 0.003, np.maximum(0.455 - x, yy - 0.085)))
        # The neck and chest, and the mane over them: locks in rows, each falling back and down from the face to the breast.
        d = melt(d, melt(egg(P, (0.14, 0.40, 0), (0.105, 0.18, 0.10)), egg(P, (0.185, 0.27, 0), (0.095, 0.15, 0.095)), 0.06), 0.02)
        d = melt(d, egg(P, (0.17, 0.545, 0), (0.09, 0.095, 0.095)), 0.03)
        for row, (n, x0, r0, x1, r1, drop, fat) in enumerate(((11, 0.235, 0.088, 0.150, 0.150, 0.030, 0.027), (13, 0.165, 0.125, 0.075, 0.165, 0.085, 0.030), (12, 0.215, 0.105, 0.165, 0.150, 0.120, 0.028))):
            for i in range(n):
                t = (2 * (i + 0.5 * (row % 2)) / (n - 1) - 1) * (2.62 if row != 1 else 2.3)
                up, out = math.cos(t), math.sin(t)
                sag = drop + 0.05 * abs(out)
                p = (x0, 0.545 + r0 * up, r0 * out)
                q = (x1, 0.545 + r1 * up - sag * (1 if up < 0.7 else 0.35), r1 * out)
                mid = tuple((u + v) / 2 + w for u, v, w in zip(p, q, (0.0, 0.022 * (1 + up) / 2, 0.022 * out)))
                d = melt(d, limb(P, p, mid, fat * 0.8, fat), 0.007)
                d = melt(d, limb(P, mid, q, fat, 0.007), 0.007)
        for j in range(4):
            for i in range(5 - j % 2):
                z0 = (i - (4 - j % 2) / 2) * 0.048
                top, low = 0.43 - j * 0.058, 0.33 - j * 0.06
                front = 0.255 + 0.012 * (j == 1) - 0.010 * j - abs(z0) * 0.55
                d = melt(d, limb(P, (front, top, z0), (front + 0.012, (top + low) / 2, z0 * 1.12), 0.022, 0.024), 0.007)
                d = melt(d, limb(P, (front + 0.012, (top + low) / 2, z0 * 1.12), (front - 0.012, low, z0 * 0.95), 0.024, 0.006), 0.007)
        for e in (-1, 1):
            for i in range(5):
                x0, y0 = 0.165 - i * 0.030, 0.40 - i * 0.004
                d = melt(d, limb(P, (x0, y0, e * 0.112), (x0 - 0.028, y0 - 0.075, e * 0.128), 0.024, 0.026), 0.008)
                d = melt(d, limb(P, (x0 - 0.028, y0 - 0.075, e * 0.128), (x0 - 0.020, y0 - 0.155, e * 0.122), 0.026, 0.006), 0.008)
        # The face: a broad brow, a deep square muzzle with its nose, the mouth's line, the jaw.
        d = melt(d, egg(P, (0.250, 0.548, 0), (0.082, 0.080, 0.070)), 0.010)
        d = melt(d, limb(P, (0.29, 0.520, 0), (0.352, 0.508, 0), 0.050, 0.041), 0.014)
        d = melt(d, limb(P, (0.28, 0.583, 0), (0.372, 0.546, 0), 0.026, 0.021), 0.010)
        d = melt(d, limb(P, (0.25, 0.462, 0), (0.352, 0.473, 0), 0.040, 0.027), 0.012)
        for e in (-1, 1):
            d = melt(d, egg(P, (0.366, 0.508, e * 0.021), (0.030, 0.026, 0.024)), 0.006)
            d = melt(d, limb(P, (0.285, 0.602, e * 0.022), (0.300, 0.590, e * 0.058), 0.016, 0.011), 0.008)
            d = melt(d, egg(P, (0.285, 0.515, e * 0.050), (0.040, 0.036, 0.024)), 0.012)
            d = melt(d, egg(P, (0.188, 0.632, e * 0.074), (0.016, 0.026, 0.022)), 0.006)
            d = np.maximum(d, -egg(P, (0.324, 0.573, e * 0.044), (0.018, 0.010, 0.013)))
        d = melt(d, egg(P, (0.392, 0.543, 0), (0.012, 0.013, 0.020)), 0.004)
        d = d + 0.007 * np.exp(-((yy - 0.484 - np.abs(z) * 0.10) / 0.005) ** 2) * (x > 0.315)
        # The tail round its haunch.
        d = melt(d, limb(P, (-0.44, 0.11, 0), (-0.47, 0.035, 0.12), 0.026, 0.02), 0.02)
        d = melt(d, limb(P, (-0.47, 0.035, 0.12), (-0.30, 0.03, 0.215), 0.02, 0.016), 0.015)
        d = melt(d, egg(P, (-0.27, 0.032, 0.22), (0.045, 0.026, 0.026)), 0.01)
        return np.maximum(d, -yy)
    return sculpt.cutdown(*sculpt.net(field, (-0.52, -0.02, -0.24), (0.53, 0.70, 0.27), 0.0085), 4400)


def put(k, m, shape, at, size, turn=0.0, angle=50):
    """A sculpted shape set down in the model, looking along its turn."""
    points, faces = shape
    c, s = math.cos(turn) * size, math.sin(turn) * size
    k.add(m, [(at[0] + x * c - z * s, at[1] + v * size, at[2] + x * s + z * c) for x, v, z in points], [tuple(f) for f in faces], angle)


# ---------------------------------------------------------------- The Public Library


def ny_public_library():
    # The New York Public Library, 1911: a long low palace of white marble on Fifth Avenue. A portico of three deep arches between
    # pairs of tall Corinthian columns, statues along its attic; wings of arched windows between columns, a gabled pavilion at each
    # end; a terrace before it, broad steps, and the two lions on their blocks. The reading room's tall arched windows look over
    # Bryant Park at the back, the narrow slits of the book stacks under them. +x is uptown, +z Fifth Avenue.
    k = Kit()
    marble, trim, worn = mat("pl_marble", 0xD6D0C3, 0.88), mat("pl_trim", 0xE2DDD1, 0.86), mat("pl_worn", 0xB9B2A3, 0.92)
    glass, bars, door = mat("pl_glass", 0x2A3238, 0.22, 0.25), mat("pl_bars", 0x3E403E, 0.6, 0.4), mat("pl_door", 0x5A4630, 0.45, 0.6)
    lamp, roof, bronze = mat("pl_lamp", 0xF0B868, 0.5, 0, 0xF0A850, 0.6), mat("pl_roof", 0x83908A, 0.75), mat("pl_bronze", 0x4A5A4C, 0.5, 0.6)
    pave = mat("pl_pave", 0xB5AFA4, 0.95)
    M, Z, L, R = 7.9, 38.7, -47.4, 65.7          # (The front's middle and its line; the two ends.)
    sill, foot, neck, eave = 1.9, 5.6, 17.2, 20.9    # (The terrace; the columns' feet and tops; the cornice.)

    def bay(F, w, fine=True, n=10):
        """One bay of the walls: a small window in the base, a tall arched one, a square one over it."""
        h = w / 2
        pierce(k, marble, F, -h, h, y(0), y(foot - 0.4), 0, 0.85, y(2.6), y(4.4), "square", 0.45, glass)
        pierce(k, marble, F, -h, h, y(foot - 0.4), y(13.4), 0, 1.45, y(6.7), y(10.7), "round", 0.55, glass, n, (trim, 0.32, 0.16))
        pierce(k, marble, F, -h, h, y(13.4), y(neck), 0, 1.15, y(14.2), y(16.2), "square", 0.45, glass, 2, (trim, 0.25, 0.14) if fine else None)
        for s in (-0.5, 0.5):
            k.box(bars, (0.09, 5.2, 0.09), (s, y(6.7), -0.45), F)
        for v in (8.2, 9.6, 10.9):
            k.box(bars, (2.9, 0.09, 0.09), (0, y(v), -0.45), F)
        k.box(bars, (0.09, 2.0, 0.09), (0, y(14.2), -0.36), F)
        if fine:
            # (A keystone carved as a lion's head, a shallow balustrade under the window.)
            k.box(trim, (0.55, 1.0, 0.45), (0, y(11.95), 0.2), F, 1.15)
            k.ball(trim, 0.3, F(0, y(12.45), 0.5), (1, 1.1, 1), 7, 5)
            railing(k, trim, F, -1.55, 1.55, y(5.75), 0.95, 0.42, 3.1, 0.32)

    def pilaster(F, s, w=1.1, d=0.3):
        k.box(trim, (w, neck - foot - 1.1, d), (s, y(foot), d / 2), F)
        k.box(trim, (w * 1.2, 0.45, d * 1.5), (s, y(foot), d * 0.7), F)
        k.box(trim, (w * 1.05, 1.1, d * 1.3), (s, y(neck - 1.1), d * 0.6), F, 1.28)

    def run(F, s0, s1, n, engaged=False, fine=True, teeth=0.0):
        """A wall of n bays, something standing between each, what they carry over them, and the parapet."""
        w = (s1 - s0) / n
        for i in range(n):
            bay(aside(F, s0 + w * (i + 0.5)), w, fine, 10 if fine else 5)
        for i in range(n + 1):
            if engaged:
                G = aside(F, s0 + w * i, 0.42)
                k.box(trim, (1.9, foot - 0.4, 1.0), (0, y(0), 0.1), G)
                corinthian(k, trim, G, y(foot), y(neck), 0.62, 9)
            else:
                pilaster(F, s0 + w * i)
        d = 0.85 if engaged else 0.3
        k.cornice(trim, F, s0, s1, [(0, y(foot - 0.45)), (0.35, y(foot - 0.4)), (0.35, y(foot)), (0, y(foot + 0.1))])
        k.cornice(worn, F, s0, s1, [(0, y(1.2)), (0.3, y(1.2)), (0.3, y(2.1)), (0, y(2.3))])
        entablature(k, trim, F, s0, s1, neck, eave, d, 0.95, teeth, True)
        k.box(trim, (s1 - s0, 1.15, 0.5), ((s0 + s1) / 2, y(eave), 0.0), F)

    # The front: six bays each side of the portico, columns between.
    front = lambda a, b: (facing((a + b) / 2, Z, 0, 1), (b - a) / 2)  # noqa: E731
    P0, P1 = M - 14.0, M + 14.0
    for a, b in ((-34.0, P0 - 4.4), (P1 + 4.4, 52.3)):
        F, h = front(a, b)
        run(F, -h, h, 5, True, True, 0.95)
    # Between them and the portico, a tall round-headed niche: someone in marble over a basin.
    for e in (-1, 1):
        c = M + e * 16.2
        F = facing(c, Z, 0, 1)
        pierce(k, marble, F, -2.2, 2.2, y(0), y(neck), 0, 1.35, y(4.4), y(10.0), "round", 1.1, marble, 12, (trim, 0.4, 0.22))
        k.cornice(trim, F, -2.2, 2.2, [(0, y(foot - 0.45)), (0.35, y(foot - 0.4)), (0.35, y(foot)), (0, y(foot + 0.1))], False)
        entablature(k, trim, F, -2.2, 2.2, neck, eave, 0.85, 0.95, 0.75)
        k.box(trim, (4.4, 1.15, 0.5), (0, y(eave), 0), F)
        k.box(trim, (2.0, 0.9, 1.1), (0, y(4.4), -0.35), F)
        statue(k, trim, F(0, y(5.3), -0.3), 3.3, None, False, "nude" if e > 0 else "bless", 600)
        k.grid(worn, [[F(math.cos(math.pi * i / 12) * r, y(v), math.sin(math.pi * i / 12) * r) for i in range(13)] for r, v in ((1.3, sill), (1.5, 2.4), (2.05, 3.0), (2.25, 3.2), (2.25, 3.45), (2.0, 3.45), (1.8, 3.1))], angle=40)
        k.poly(mat("pl_water", 0x55696C, 0.1, 0.1), *[F(math.cos(math.pi * i / 12) * 1.9, y(3.28), math.sin(math.pi * i / 12) * 1.9) for i in range(13)])
        k.box(trim, (1.6, 1.0, 0.5), (0, y(3.45), 0.1), F)
        k.ball(trim, 0.34, F(0, y(3.95), 0.4), (1, 1, 0.9), 8, 6)
    # The pavilion at each end: a great window between pairs of columns, a gable full of figures over them.
    for a, b in ((L, -34.0), (52.3, R)):
        c, h = (a + b) / 2, (b - a) / 2
        F = facing(c, Z + 1.6, 0, 1)
        pierce(k, marble, F, -h, h, y(0), y(foot - 0.4), 0, 0.95, y(2.6), y(4.4), "square", 0.45, glass)
        pierce(k, marble, F, -h, h, y(foot - 0.4), y(neck), 0, 2.0, y(6.9), y(12.2), "round", 0.7, glass, 14, (trim, 0.45, 0.24))
        for s in (-0.68, 0.68):
            k.box(bars, (0.1, 6.9, 0.1), (s, y(6.9), -0.6), F)
        for v in (8.6, 10.4, 12.2):
            k.box(bars, (4.0, 0.12, 0.1), (0, y(v), -0.6), F)
        k.box(trim, (0.75, 1.4, 0.6), (0, y(13.9), 0.25), F, 1.2)
        railing(k, trim, F, -2.3, 2.3, y(5.9), 0.95, 0.42, 4.6, 0.4)
        for q in (-1, 1):
            k.box(trim, (3.4, foot, 1.9), (q * (h - 1.7), y(0), 0.75), F)
            for s in (h - 2.55, h - 0.85):
                corinthian(k, trim, aside(F, q * s, 0.75), y(foot), y(neck), 0.62, 11)
            flat(k, marble, facing(c + q * h, Z + 0.8, q, 0), -0.8, 0.8, 0, neck)
        entablature(k, trim, F, -h, h, neck, eave, 1.5, 0.9, 0.75)
        temple_front(k, marble, trim, aside(F, 0, 1.5), h - 0.1, y(eave), 3.3, 9.0, 0.8)
        for q in (-1, 1):
            k.poly(roof, (c + q * h, y(eave + 0.4), Z + 3.0), (c, y(eave + 4.2), Z + 3.0), (c, y(eave + 4.2), Z - 9.0), (c + q * h, y(eave + 0.4), Z - 9.0))
    # The two ends, and the back under the reading room.
    for x, q in ((R, 1), (L, -1)):
        F = facing(x, -0.9, q, 0)
        run(F, -39.5, 39.5, 15, False, False)
    B = facing((L + R) / 2, -40.6, 0, -1)
    half, many = (R - L) / 2, 19
    w = 2 * half / many
    for i in range(many):
        G = aside(B, -half + w * (i + 0.5))
        inner = 1 <= i < many - 1
        for e in (-1, 1):
            pierce(k, marble, G, min(0, e * w / 2), max(0, e * w / 2), y(0), y(19.4), e * w / 4, 0.42, y(3.4), y(18.2), "square", 0.7, glass)
        k.box(trim, (0.7, 18.0, 0.5), (-w / 2, y(1.0), 0.2), G)
        if inner:
            pierce(k, marble, G, -w / 2, w / 2, y(19.4), y(29.4), 0, 2.0, y(20.6), y(25.6), "round", 0.8, glass, 12, (trim, 0.4, 0.2))
            for s in (-0.7, 0.7):
                k.box(bars, (0.12, 6.6, 0.12), (s, y(20.6), -0.7), G)
            for v in (22.4, 24.2, 25.7):
                k.box(bars, (4.0, 0.12, 0.12), (0, y(v), -0.7), G)
            k.box(trim, (0.9, 8.6, 0.4), (-w / 2, y(20.2), 0.15), G)
    k.cornice(trim, B, -half, half, [(0, y(18.9)), (0.35, y(19.0)), (0.5, y(19.5)), (0.5, y(19.8)), (0, y(20.0))])
    k.cornice(worn, B, -half, half, [(0, y(0)), (0.5, y(0)), (0.5, y(2.2)), (0, y(2.5))])
    a, b = L + w, R - w
    entablature(k, trim, aside(B, 0), -half + w, half - w, 29.0, 31.4, 0.2, 0.8, 0.9)
    # What stands over the wings: the reading room under its long roof, the hall behind the portico, the wings' low roofs.
    for x, q in ((a, -1), (b, 1)):
        flat(k, marble, facing(x, -25.3, q, 0), -15.3, 15.3, eave, 31.4)
    flat(k, marble, facing((a + b) / 2, -10.0, 0, 1), -(b - a) / 2, (b - a) / 2, eave, 31.4)
    for s in range(-7, 8):
        G = facing((a + b) / 2 + s * 6.4, -9.95, 0, 1)
        k.poly(glass, *[G(math.cos(math.pi * i / 8) * 1.8, y(26.6 + math.sin(math.pi * i / 8) * 1.8), 0) for i in range(9)], G(-1.8, y(24.0)), G(1.8, y(24.0)))

    def hip(x0, x1, z0, z1, v0, v1, over=0.4):
        t = min(x1 - x0, z1 - z0) / 2
        low = [(x0 - over, y(v0), z0 - over), (x1 + over, y(v0), z0 - over), (x1 + over, y(v0), z1 + over), (x0 - over, y(v0), z1 + over)]
        high = [(x0 + t, y(v1), z0 + t), (x1 - t, y(v1), z0 + t), (x1 - t, y(v1), z1 - t), (x0 + t, y(v1), z1 - t)]
        k.grid(roof, [low, high], True, 20)

    hip(a, b, -40.6, -10.0, 31.4, 36.2)
    k.box(marble, (30.4, 6.6, 36.8), (7.0, y(eave), 8.4))
    hip(-8.2, 22.2, -14.0, 26.8, 27.5, 33.0)
    for x0, x1, z0, z1 in ((48.0, 65.3, -40.2, 38.2), (-47.0, -29.7, -40.2, 38.2), (-34.0, 52.3, 27.0, 38.2)):
        hip(x0, x1, z0, z1, eave + 0.6, eave + 3.6, 0)

    # The portico: three deep arches, lamplight behind the doors at the back of them.
    zp, top = 44.6, 26.2
    P = facing(M, zp, 0, 1)
    floor = 3.6
    for c in (-9.0, 0.0, 9.0):
        pierce(k, marble, P, c - 4.5, c + 4.5, y(0), y(neck), c, 2.8, y(floor), y(11.4), "round", 5.2, None, 18, (trim, 0.55, 0.22))
        k.poly(pave, *[P(c + s, y(floor + 0.02), d) for s, d in ((-2.8, 0), (2.8, 0), (2.8, -5.2), (-2.8, -5.2))])
        pierce(k, marble, P, c - 2.9, c + 2.9, y(floor), y(14.4), c, 1.75, y(floor), y(10.8), "round", 0.5, glass, 12, (trim, 0.35, 0.2), -5.1)
        k.box(door, (3.5, 4.6, 0.2), (c, y(floor), -5.45), P)
        for s in (-0.85, 0.0, 0.85):
            k.box(trim if s else bronze, (0.12, 4.6, 0.12), (c + s, y(floor), -5.3), P)
        k.box(trim, (3.7, 0.45, 0.4), (c, y(floor + 4.6), -5.3), P)
        k.poly(lamp, *[P(c + math.cos(math.pi * i / 10) * 1.6, y(10.8 + math.sin(math.pi * i / 10) * 1.6), -5.5) for i in range(11)], P(c - 1.6, y(8.9), -5.5), P(c + 1.6, y(8.9), -5.5))
        for s in (-0.8, 0.0, 0.8):
            k.box(bars, (0.09, 3.4, 0.09), (c + s, y(8.7), -5.4), P)
        # (The lantern hung in the arch, a carved head on its keystone.)
        k.pipe(bars, [P(c, y(14.1), -2.0), P(c, y(11.2), -2.0)], 0.04, 4)
        k.turned(lamp, [(0.12, y(9.9)), (0.42, y(10.2)), (0.45, y(11.0)), (0.1, y(11.4))], 8, P(c, 0, -2.0), angle=30)
        k.box(trim, (0.95, 1.9, 0.6), (c, y(13.9), 0.25), P, 1.2)
        k.ball(trim, 0.46, P(c, y(15.1), 0.75), (0.95, 1.2, 0.9), 9, 7)
        for e in (-1, 1):
            k.relief(trim, P, c + min(e * 1.5, e * 3.3), c + max(e * 1.5, e * 3.3), y(14.7), y(16.4), 9, 6, lambda s, v: 0.05 + 0.2 * abs(math.sin(s * 3.1 + v * 1.7) * math.cos(v * 2.9 - s)))
    for e in (-1, 1):
        flat(k, marble, P, min(e * 13.5, e * 14.0), max(e * 13.5, e * 14.0), 0, neck)
        flat(k, marble, facing(M + e * 14.0, (Z + zp) / 2, e, 0), -(zp - Z) / 2, (zp - Z) / 2, 0, neck)
    for c in (-13.0, -4.5, 4.5, 13.0):
        k.box(trim, (4.3, 3.4, 3.1), (c, y(sill), 1.5), P)
        k.box(trim, (4.6, 0.35, 3.4), (c, y(foot - 0.35), 1.5), P)
        k.box(trim, (4.6, 0.5, 3.4), (c, y(sill), 1.5), P)
        for s in (-1.06, 1.06):
            corinthian(k, trim, aside(P, c + s, 1.65), y(foot), y(neck), 0.78, 16)
    k.box(trim, (30.6, 0.3, 3.0), (0, y(neck), 1.2), P)
    entablature(k, trim, P, -15.3, 15.3, neck, eave, 2.6, 1.25, 0.72)
    for e in (-1, 1):
        entablature(k, trim, facing(M + e * 15.3, (Z + zp + 2.6) / 2, e, 0), -(zp + 2.6 - Z) / 2, (zp + 2.6 - Z) / 2, neck, eave, 0.0, 1.25, 0.72)
    letters(k, bars, P, "THE NEW YORK PUBLIC LIBRARY", 0, y(18.75), 0.82, 2.63, 25.0, 2)
    # The attic: what each of the three founders gave cut in it, six figures standing before it.
    k.box(marble, (29.4, top - eave, 7.2), (M, y(eave), zp - 2.7))
    A = aside(P, 0, 0.9)
    k.cornice(trim, A, -14.9, 14.9, [(0, y(eave)), (0.35, y(eave)), (0.35, y(eave + 0.7)), (0, y(eave + 0.85))])
    k.cornice(trim, A, -14.7, 14.7, [(0, y(top - 0.9)), (0.2, y(top - 0.8)), (0.7, y(top - 0.45)), (0.75, y(top)), (-0.6, y(top + 0.05))])
    for e in (-1, 1):
        k.cornice(trim, facing(M + e * 14.7, zp - 2.7, e, 0), -3.6, 3.6, [(0, y(top - 0.9)), (0.2, y(top - 0.8)), (0.7, y(top - 0.45)), (0.75, y(top)), (-0.6, y(top + 0.05))])
    for c, lines in ((9.0, ("THE LENOX LIBRARY", "FOUNDED BY", "JAMES LENOX", "MDCCCLXX")), (0.0, ("THE ASTOR LIBRARY", "FOUNDED BY", "JOHN JACOB ASTOR", "MDCCCXLVIII")), (-9.0, ("THE TILDEN TRUST", "FOUNDED BY", "SAMUEL J TILDEN", "MDCCCLXXXVI"))):
        k.grid(trim, [[A(c + s, y(v), d) for s, v in ((-w_, 22.0 + i_), (w_, 22.0 + i_), (w_, 25.0 - i_), (-w_, 25.0 - i_))] for w_, i_, d in ((2.55, 0, 0), (2.55, 0, 0.12), (2.35, 0.18, 0.12), (2.35, 0.18, 0.02))], True, 20)
        for i, words in enumerate(lines):
            letters(k, bars, A, words, c, y(24.2 - i * 0.6), 0.34, 0.04, 4.2)
    for i, c in enumerate((-13.0, -5.55, -3.45, 3.45, 5.55, 13.0)):
        k.box(trim, (1.35, 0.8, 1.35), (c, y(eave), 1.75), P)
        statue(k, trim, P(c, y(eave + 0.8), 1.75), 3.7, None, False, ("robe", "god", "veil", "bless", "cloak", "robe")[i], 520)
    hip(M - 14.4, M + 14.4, zp - 6.2, zp + 0.8, top, top + 1.4, 0)
    for s in np.linspace(-13.6, 13.6, 15):
        k.box(trim, (0.5, 0.7, 0.35), (float(s), y(top), 1.4), P, 0.4)

    # The terrace, with its balustrade; the steps up to the portico, and those up from the avenue between the lions.
    x0, x1, z1, half = -58.0, 77.0, 62.0, 14.6
    for i in range(10):
        k.box(pave, (2 * half + 1.8, 0.175, 3.6 + (9 - i) * 0.4), (M, y(sill + 0.17 * i), zp + 2.2 + (3.6 + (9 - i) * 0.4) / 2 - 1.8))
    for i in range(11):
        z = z1 - 0.4 * i
        k.poly(pave, (M - half, y(sill * i / 11), z), (M + half, y(sill * i / 11), z), (M + half, y(sill * (i + 1) / 11), z), (M - half, y(sill * (i + 1) / 11), z))
        k.poly(pave, (M - half, y(sill * (i + 1) / 11), z), (M + half, y(sill * (i + 1) / 11), z), (M + half, y(sill * (i + 1) / 11), z - 0.4), (M - half, y(sill * (i + 1) / 11), z - 0.4))
    k.poly(pave, *[(x, y(sill), z) for x, z in ((x0, Z), (x1, Z), (x1, z1 - 4.4), (x0, z1 - 4.4))])
    for a, b in ((x0, M - half), (M + half, x1)):
        k.poly(pave, *[(x, y(sill), z) for x, z in ((a, z1 - 4.4), (b, z1 - 4.4), (b, z1), (a, z1))])
        F = facing((a + b) / 2, z1, 0, 1)
        h = (b - a) / 2
        flat(k, worn, F, -h, h, -0.6, sill)
        k.cornice(trim, F, -h, h, [(0, y(sill - 0.25)), (0.14, y(sill - 0.25)), (0.14, y(sill)), (0, y(sill))])
        clear = 5.4                                      # (Where the lion's block stands.)
        lo, hi = (-h + clear, h) if a > M else (-h, h - clear)
        lo, hi = -hi, -lo                                # (Along the wall runs the other way from x.)
        railing(k, trim, F, lo, hi, y(sill), 1.0, 0.72, 4.2, -0.25)
        end = a if a < M else b
        q = -1 if a < M else 1
        E = facing(end, (Z + z1) / 2, q, 0)
        flat(k, worn, E, -(z1 - Z) / 2, (z1 - Z) / 2, -0.6, sill)
        railing(k, trim, E, -(z1 - Z) / 2, (z1 - Z) / 2, y(sill), 1.0, 0.72, 4.2, -0.25)
        near = b if a < M else a
        flat(k, worn, facing(near, z1 - 2.2, -q, 0), -2.2, 2.2, -0.6, sill)
    beast = lying_lion()
    for e in (-1, 1):
        c = M + e * (half + 2.7)
        for w_, h_, l_, v in ((3.5, 0.5, 6.9, 0.0), (3.0, 2.5, 6.3, 0.5), (3.4, 0.3, 6.8, 3.0), (2.7, 0.25, 6.0, 3.3)):
            k.box(trim if v else worn, (w_, h_, l_), (c, y(v), z1 - 2.6))
        put(k, trim, beast, (c, y(3.52), z1 - 2.6), 5.5, math.pi / 2)
        # A great urn beside the portico's steps, and a flag on a bronze foot further along.
        k.box(trim, (1.7, 1.5, 1.7), (M + e * 18.6, y(sill), 50.4))
        k.turned(trim, [(0.35, y(3.4)), (0.55, y(3.6)), (0.3, y(3.9)), (0.85, y(4.5)), (1.05, y(5.1)), (1.3, y(5.5)), (1.2, y(5.55)), (0.9, y(5.3))], 16, (M + e * 18.6, 0, 50.4))
        p = (M + e * 33.0, 54.0)
        k.turned(bronze, [(1.35, y(sill)), (1.35, y(2.3)), (1.0, y(2.5)), (0.85, y(3.3)), (0.95, y(3.6)), (0.5, y(4.1)), (0.42, y(5.2)), (0.6, y(5.4)), (0.2, y(5.9))], 12, (p[0], 0, p[1]))
        for i in range(4):
            t = TAU * (i + 0.5) / 4
            statue(k, bronze, (p[0] + math.cos(t) * 0.95, y(2.4), p[1] + math.sin(t) * 0.95), 1.3, t, False, "robe", 120)
        flown(k, (p[0], y(5.6), p[1]), 20.0, 4.4, 2.4, "stars", (0.95, 0.3))
    return k.node("ny-public-library", 6.0, 0.5, 14)


# ---------------------------------------------------------------- Grand Central


def grand_central():
    # Grand Central Terminal, 1913: its limestone upper storeys, standing on the terrace that Park Avenue goes round (the shops
    # under that are a light shape of their own: scripts/new-york/shapes/grand-central.mjs). Three arched windows as tall as a house
    # between fluted columns, an oval window in carving between each; over the middle the clock, with Mercury, his eagle's wings
    # spread, Hercules and Minerva round it; behind them the green copper roof. -x is the front, to the south, +z east.
    k = Kit()
    lime, trim, carved = mat("gct_stone", 0xB8AD98, 0.9), mat("gct_trim", 0xC4BAA6, 0.88), mat("gct_carved", 0x9C917E, 0.9)
    glass, bars, copper = mat("gct_glass", 0x333D42, 0.2, 0.3), mat("gct_bars", 0x655D50, 0.55, 0.5), mat("gct_copper", 0x7FA391, 0.75)
    dark, bronze = mat("gct_ink", 0x5B5346, 0.9), mat("gct_bronze", 0x3F4238, 0.5, 0.6)
    face, gold, blue, red = mat("gct_face", 0xF3E7C2, 0.5, 0, 0xF0DFAE, 0.35), mat("gct_gold", 0xD0A23C, 0.35, 0.7), mat("gct_blue", 0x2F6E8C, 0.4), mat("gct_red", 0x7C3A2C, 0.6)
    low, foot, neck, eave, attic = 7.0, 8.7, 25.4, 30.0, 36.3
    A0, A1, B, back = -36.0, -33.5, 46.0, 51.0            # (The corners' plane, the wall behind the columns; the sides; the back.)

    def oval(F, s, v, a, b, d, n=20):
        return [F(s + math.cos(TAU * i / n) * a, y(v) + math.sin(TAU * i / n) * b, d) for i in range(n)]

    def garland(F, s, v, a, b, d, wide, n=22, m=carved):
        """Fruit and leaves heaped round an oval."""
        for i in range(n):
            t = TAU * i / n
            r = 0.27 * wide * (1.15 + 0.35 * math.sin(i * 2.4))
            k.ball(m, r * 1.5, F(s + math.cos(t) * (a + wide * 0.45), y(v) + math.sin(t) * (b + wide * 0.45), d + 0.1), (1, 1, 1), 6, 4)

    def cartouche(F, s, v, a, b, d=0.0):
        """A great carved shield: its boss, a scrolled edge, a crest and what hangs under it."""
        k.grid(carved, [oval(F, s, v, a * q, b * q, d + e, 18) for q, e in ((1.12, 0), (1.12, 0.5), (0.9, 0.62), (0.84, 0.35), (0.5, 0.62), (0.06, 0.72))], True, 50)
        garland(F, s, v, a, b, d + 0.25, a * 0.42, 16)
        for e in (-1, 1):
            k.pipe(carved, [F(s + e * a * 0.4, y(v + b * 1.25), d + 0.4), F(s + e * a * 1.35, y(v + b * 0.95), d + 0.45), F(s + e * a * 1.55, y(v + b * 0.2), d + 0.35), F(s + e * a * 1.2, y(v - b * 0.7), d + 0.3)], [a * 0.16, a * 0.24, a * 0.2, a * 0.08], 6)
        k.ball(carved, a * 0.42, F(s, y(v + b * 1.3), d + 0.35), (1.5, 0.9, 1), 8, 6)
        k.ball(carved, a * 0.36, F(s, y(v - b * 1.25), d + 0.3), (1.6, 0.8, 0.9), 8, 6)

    def arched(F, s0, s1, mid, half=4.5, fine=True):
        top = 23.1 - half
        pierce(k, lime, F, s0, s1, y(low), y(neck), mid, half, y(foot - 0.9), y(top), "round", 1.1, glass, 20 if fine else 14, (trim, 0.85, 0.28))
        for i in range(1, 6):
            s = mid - half + 2 * half * i / 6
            k.box(bars, (0.2, top - foot + 0.9 + math.sqrt(max(0, half ** 2 - (s - mid) ** 2)), 0.16), (s, y(foot - 0.9), -0.98), F)
        for v in np.arange(9.2, 22.6, 1.45):
            h = half if v < top else math.sqrt(max(0.1, half ** 2 - (v - top) ** 2))
            k.box(bars, (2 * h, 0.3 if fine else 0.24, 0.2), (mid, y(float(v)), -0.94), F)
        k.box(trim, (1.3, 2.1, 0.9), (mid, y(23.2), 0.4), F, 1.25)
        k.ball(carved, 0.55, F(mid, y(24.3), 0.95), (1, 1.15, 0.8), 8, 6)

    def oculus(F, s0, s1, mid, fine=True):
        pierce(k, lime, F, s0, s1, y(low), y(18.0), mid, 1.75, y(foot - 0.6), y(16.9), "square", 0.6, glass, 2, (trim, 0.4, 0.2))
        for s in (-0.6, 0.6):
            k.box(bars, (0.14, 8.8, 0.14), (mid + s, y(foot - 0.6), -0.5), F)
        for v in np.arange(9.6, 16.5, 1.4):
            k.box(bars, (3.5, 0.16, 0.14), (mid, y(float(v)), -0.5), F)
        flat(k, lime, F, s0, s1, 18.0, neck)
        k.poly(glass, *oval(F, mid, 21.0, 1.1, 1.55, 0.06))
        k.grid(trim, [oval(F, mid, 21.0, 1.1 + q, 1.55 + q, d) for q, d in ((0, 0.06), (0, 0.34), (0.3, 0.42), (0.42, 0.0))], True, 30)
        k.box(bars, (0.08, 3.1, 0.08), (mid, y(19.45), 0.1), F)
        k.box(bars, (2.2, 0.08, 0.08), (mid, y(21.0), 0.1), F)
        garland(F, mid, 21.0, 1.4, 1.85, 0.2, 0.85, 22 if fine else 14)
        k.ball(carved, 0.6, F(mid, y(23.6), 0.35), (1.7, 0.9, 0.9), 8, 6)
        k.ball(carved, 0.5, F(mid, y(18.4), 0.35), (1.9, 0.8, 0.9), 8, 6)

    def column(F, s, d, flutes):
        G = aside(F, s, d)
        k.box(trim, (2.7, foot - low, 2.7), (0, y(low), 0), G)
        corinthian(k, trim, G, y(foot), y(neck), 0.92, flutes)

    # The front.
    F = facing(A1, 0, -1, 0)
    arched(F, -8.2, 8.2, 0)
    for e in (-1, 1):
        a, b = sorted((e * 8.2, e * 17.9))
        oculus(F, a, b, e * 13.05)
        a, b = sorted((e * 17.9, e * 34.4))
        arched(F, a, b, e * 25.7)
        for s in (6.7, 9.8, 16.3, 19.4, 32.1):
            column(F, e * s, 1.5, 16)
        C = facing(A0, 0, -1, 0)
        a, b = sorted((e * 34.4, e * B))
        flat(k, lime, C, a, b, low, neck)
        flat(k, lime, facing((A0 + A1) / 2, -e * 34.4, 0, e), -1.25, 1.25, low, neck)
        k.box(trim, (1.5, neck - low, 0.3), (e * 35.4, y(low), 0.1), C)
        for v in (11.0, 14.5, 18.0, 21.5):              # (The joints of its courses.)
            k.box(carved, (abs(b - a), 0.06, 0.02), ((a + b) / 2, y(v), 0.005), C)
    # The two sides: the same bays, three arches each.
    for e in (-1, 1):
        G, H = facing((A0 + back) / 2, e * (B - 1.7), 0, e), facing((A0 + back) / 2, e * B, 0, e)
        half = (back - A0) / 2
        for a, b, kind in ((-half, -half + 9, "wall"), (-half + 9, -half + 17, "eye"), (-half + 17, -half + 32, "arch"), (-half + 32, -half + 40, "eye"), (-half + 40, -half + 55, "arch"), (-half + 55, -half + 63, "eye"), (-half + 63, -half + 78, "arch"), (-half + 78, half, "wall")):
            c = (a + b) / 2
            if kind == "wall":
                flat(k, lime, H, a, b, low, neck)
                q = b if a < 0 else a
                x = H(q, 0)[0]
                flat(k, lime, facing(x, e * (B - 0.85), -e if a < 0 else e, 0), -0.85, 0.85, low, neck)
            elif kind == "eye":
                oculus(G, a, b, c, False)
                for s in (-3.0, 3.0):
                    column(G, c + s, 1.1, 8)
            else:
                arched(G, a, b, c, 4.5, False)
                for s in (-6.4, 6.4):
                    column(G, c + s, 1.1, 8)
    flat(k, lime, facing(back, 0, 1, 0), -B, B, low, attic)
    # What the columns carry, all the way round; the storey over that, with its shields.
    for F_, h in ((facing(A0, 0, -1, 0), B), (facing((A0 + back) / 2, B, 0, 1), (back - A0) / 2), (facing((A0 + back) / 2, -B, 0, -1), (back - A0) / 2)):
        k.box(trim, (2 * h, 0.25, 3.0), (0, y(neck), -1.4), F_)
        entablature(k, trim, F_, -h, h, neck, eave, 0.05, 1.5, 1.05)
        U = aside(F_, 0, -0.9)
        flat(k, lime, U, -h, h, eave, attic - 0.2)
        k.cornice(trim, U, -h, h, [(0, y(eave)), (0.4, y(eave)), (0.4, y(eave + 0.8)), (0, y(eave + 1.0))])
        k.cornice(trim, U, -h, h, [(0, y(attic - 1.0)), (0.3, y(attic - 0.9)), (0.75, y(attic - 0.5)), (0.75, y(attic)), (-0.7, y(attic + 0.05))])
        for e in (-1, 1):
            c = e * (h - 4.3)
            k.box(trim, (8.2, 7.4, 1.6), (c, y(eave), 0.1), U)
            k.grid(trim, [[U(c + math.cos(math.pi * i / 10) * 4.1, y(eave + 7.4 + math.sin(math.pi * i / 10) * 1.3), d) for i in range(11)] for d in (0.9, -0.7)], angle=40)
            k.poly(trim, *[U(c + math.cos(math.pi * i / 10) * 4.1, y(eave + 7.4 + math.sin(math.pi * i / 10) * 1.3), 0.9) for i in range(11)])
            cartouche(U, c, eave + 4.4, 1.6, 2.1, 0.9)
    U = facing(A0 + 0.9, 0, -1, 0)
    for e in (-1, 1):
        k.box(trim, (5.6, 5.2, 1.0), (e * 13.7, y(eave + 0.4), 0.1), U)
        cartouche(U, e * 13.7, eave + 3.2, 1.35, 1.6, 0.6)
        for c in (20.6, 29.2):
            k.grid(trim, [[U(e * c + s * w, y(eave + 3.0 + q * h), d) for s, q in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for w, h, d in ((3.7, 1.35, 0), (3.7, 1.35, 0.14), (3.45, 1.1, 0.14), (3.45, 1.1, 0.02))], True, 20)
    # The middle: its name on a panel under a wide curved gable, broken round the clock.
    N = aside(U, 0, 1.0)
    k.box(trim, (20.6, 7.0, 2.6), (0, y(eave), -1.2), N)
    k.grid(trim, [[N(s * w, y(33.6 + q * h), d) for s, q in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for w, h, d in ((7.9, 1.85, 0.1), (7.9, 1.85, 0.4), (7.45, 1.45, 0.4), (7.45, 1.45, 0.16))], True, 20)
    letters(k, dark, N, "GRAND CENTRAL", 0, y(33.75), 0.95, 0.18, 11.5, 2)
    letters(k, dark, N, "TERMINAL", 0, y(32.45), 0.95, 0.18, 7.6, 2)
    for e in (-1, 1):
        k.pipe(carved, [N(e * 8.9, y(35.2), 0.4), N(e * 9.3, y(33.8), 0.7), N(e * 8.8, y(32.6), 0.6), N(e * 9.1, y(31.6), 0.4)], [0.5, 0.75, 0.55, 0.25], 7)
    arc = lambda t, r=0.0: ((11.6 + r) * math.cos(t), 33.2 + (8.3 + r) * math.sin(t))  # noqa: E731
    for e in (-1, 1):
        ts = [mix(0.47, 1.30, i / 9) for i in range(10)]
        rows = []
        for r, d in ((0.0, 0.0), (0.0, 0.9), (0.55, 1.35), (0.9, 1.4), (0.9, -1.6)):
            rows.append([N(e * arc(t, r)[0], y(arc(t, r)[1]), d) for t in ts])
        k.grid(trim, rows, angle=25)
        k.poly(trim, *[N(e * arc(ts[0], q)[0], y(arc(ts[0], q)[1]), d) for q, d in ((0, 0), (0, 0.9), (0.9, 1.4), (0.9, -1.6))])
        k.grid(lime, [[N(e * arc(t)[0], y(arc(t)[1]), 0.05) for t in ts], [N(e * arc(t)[0], y(36.9), 0.05) for t in ts]])
        for i in range(12):                              # (Fruit and flowers tumbling out from under the clock.)
            q = i / 11
            k.ball(carved, 0.62 - q * 0.3, N(e * (2.6 + q * 5.4), y(37.6 + 0.35 * math.sin(i * 2.1) - q * 0.1), 0.55), (1.2, 1, 1), 6, 5)
    c = 39.7
    k.grid(carved, [oval(N, 0, c, r, r, d, 28) for r, d in ((2.95, -1.2), (2.95, 1.2), (2.75, 1.45), (2.35, 1.45), (2.2, 1.2))], True, 30)
    k.poly(red, *oval(N, 0, c, 2.25, 2.25, 1.2, 28))
    k.grid(gold, [oval(N, 0, c, r, r, d, 28) for r, d in ((2.22, 1.2), (2.22, 1.32), (2.1, 1.32), (2.1, 1.2))], True, 30)
    k.grid(gold, [oval(N, 0, c, r, r, d, 24) for r, d in ((1.36, 1.2), (1.36, 1.3), (1.24, 1.3), (1.24, 1.2))], True, 30)
    k.poly(blue, *oval(N, 0, c, 1.26, 1.26, 1.24, 24))
    for i in range(12):
        t = TAU * i / 12
        o = (math.cos(t) * 1.74, c + math.sin(t) * 1.74)
        k.poly(face, *[N(o[0] + math.cos(TAU * j / 10) * 0.34, y(o[1] + math.sin(TAU * j / 10) * 0.34), 1.25) for j in range(10)])
        u = (math.cos(t), math.sin(t))
        k.poly(dark, *[N(o[0] + u[0] * a - u[1] * b, y(o[1] + u[1] * a + u[0] * b), 1.27) for a, b in ((-0.24, -0.07), (0.24, -0.1), (0.24, 0.1), (-0.24, 0.07))])
    for t, long, w in ((math.radians(62), 1.75, 0.07), (math.radians(148), 1.2, 0.1)):
        u = (-math.cos(t), math.sin(t))
        k.poly(gold, *[N(u[0] * a - u[1] * b, y(c + u[1] * a + u[0] * b), 1.36) for a, b in ((-0.3, -w), (long * 0.7, -w * 1.4), (long, 0), (long * 0.7, w * 1.4), (-0.3, w))])
    k.ball(gold, 0.16, N(0, y(c), 1.36), (1, 1, 1), 8, 5)

    # The group over it. Mercury stands on the clock, a hand thrown out, his staff in the other, his eagle behind him.
    front = math.pi
    pose = {"strong": 1.06, "chest": (0.01, 0.73, 0.0), "neck": (0.015, 0.835, 0.0), "head": (0.035, 0.925, 0.008),
            "arm_r": ((0.0, 0.80, 0.12), (0.03, 0.845, 0.245), (0.06, 0.925, 0.355)), "arm_l": ((0.0, 0.80, -0.12), (0.05, 0.745, -0.225), (0.09, 0.845, -0.30)),
            "leg_l": ((0.0, 0.50, -0.05), (0.09, 0.30, -0.09), (0.0, 0.06, -0.10)), "leg_r": ((0, 0.50, 0.05), (0.03, 0.27, 0.06), (0.02, 0.05, 0.06))}
    body, _, _ = sculpt.body(pose)

    def mercury(P):
        x, v, z = P[..., 0], P[..., 1], P[..., 2]
        d = body(P)
        # His cloak off one shoulder, across the hips and blown out behind; the winged cap; the caduceus.
        d = sculpt.melt(d, sculpt.limb(P, (0.05, 0.56, -0.08), (0.02, 0.50, 0.10), 0.045, 0.04) + 0.008 * np.sin(v * 190 + z * 60), 0.02)
        d = sculpt.melt(d, sculpt.limb(P, (-0.02, 0.50, 0.09), (-0.05, 0.22, 0.13), 0.05, 0.035) + 0.010 * np.sin(z * 170 + x * 80), 0.03)
        d = sculpt.melt(d, sculpt.limb(P, (-0.04, 0.80, -0.08), (-0.12, 0.70, -0.24), 0.045, 0.05) + 0.010 * np.sin(v * 130 + z * 70), 0.03)
        d = sculpt.melt(d, sculpt.limb(P, (-0.06, 0.80, 0.08), (-0.14, 0.74, 0.27), 0.05, 0.06) + 0.012 * np.sin(v * 120 - z * 70), 0.03)
        d = sculpt.melt(d, sculpt.egg(P, (0.02, 0.968, 0.008), (0.062, 0.022, 0.058)), 0.008)
        for e in (-1, 1):
            d = sculpt.melt(d, sculpt.egg(P, (-0.01, 1.005, 0.008 + e * 0.052), (0.034, 0.042, 0.010)), 0.006)
        d = np.minimum(d, sculpt.limb(P, (0.11, 0.70, -0.27), (0.11, 1.05, -0.35), 0.010, 0.010))
        for q in (0.0, 1.0):
            t = np.clip((v - 0.86) / 0.17, 0, 1)
            sway = 0.038 * np.sin(t * TAU + q * math.pi) * (1 - 0.3 * t)
            d = np.minimum(d, np.maximum(np.hypot(x - 0.11, z + 0.27 + (v - 0.70) * 0.229 - sway) - 0.011, np.abs(v - 0.945) - 0.085))
        return d
    put(k, carved, sculpt.cutdown(*sculpt.net(mercury, (-0.30, -0.02, -0.46), (0.30, 1.1, 0.46), 0.0105), 3000), N(0, y(42.4), 0.3), 8.6, front, 55)
    k.box(carved, (3.4, 2.2, 2.0), (0, y(40.8), -0.4), N, 0.6)
    for e in (-1, 1):
        # A wing, in three rows of feathers.
        for row, (r0, r1, d0) in enumerate(((0.0, 1.0, -0.55), (0.0, 0.66, -0.36), (0.0, 0.36, -0.2))):
            top, tip = [], []
            for i in range(17):
                q = i / 16
                s, v = 0.7 + 5.2 * q, 44.4 + 2.6 * math.sin(q * 1.9) - 0.4 * q
                long = (2.9 - 1.2 * q) * r1 * (1.0 if i % 2 else 0.86)
                top.append(N(e * s, y(v), d0 - 0.5 * q))
                tip.append(N(e * (s + 0.75 * q * r1), y(v - long), d0 - 0.25 - 0.5 * q))
            k.grid(carved, [top, [tuple((a + b) / 2 + (0.0 if j != 0 else -0.22) for j, (a, b) in enumerate(zip(p, q_))) for p, q_ in zip(top, tip)], tip], angle=12)
        k.pipe(carved, [N(e * (0.7 + 5.2 * q), y(44.4 + 2.6 * math.sin(q * 1.9) - 0.4 * q), -0.4 - 0.5 * q) for q in (0, 0.25, 0.5, 0.75, 1.0)], [0.42, 0.36, 0.3, 0.22, 0.1], 7)

    def seated(gown):
        """Someone reclining, legs stretched to one side (their left), an arm on a knee."""
        J = {"strong": 1.0 if gown else 1.2, "beard": 0 if gown else 1, "hips": (0, 0.16, 0.05), "chest": (-0.015, 0.375, 0.035), "neck": (0.0, 0.48, 0.03), "head": (0.03, 0.572, 0.015),
             "arm_l": ((0.0, 0.445, -0.085), (0.10, 0.33, -0.15), (0.15, 0.33, -0.05)) if not gown else ((0.0, 0.445, -0.085), (0.08, 0.36, -0.17), (0.07, 0.53, -0.09)),
             "arm_r": ((0.0, 0.445, 0.15), (-0.05, 0.30, 0.23), (0.02, 0.17, 0.27)),
             "leg_l": ((0.02, 0.15, 0.0), (0.16, 0.27, -0.10), (0.14, 0.05, -0.19)), "leg_r": ((0.03, 0.14, 0.09), (0.17, 0.14, -0.05), (0.11, 0.05, -0.30))}
        f, _, _ = sculpt.body(J)

        def field(P):
            x, v, z = P[..., 0], P[..., 1], P[..., 2]
            d = f(P)
            cloth = 0.010 * np.sin(z * 95 + v * 60 + x * 40)
            if gown:
                for a, b, r0, r1 in (((0.02, 0.16, 0.06), (0.16, 0.24, -0.09), 0.085, 0.07), ((0.16, 0.24, -0.09), (0.14, 0.05, -0.20), 0.07, 0.075), ((0.05, 0.10, 0.06), (0.13, 0.08, -0.28), 0.08, 0.055), ((0.02, 0.46, -0.05), (0.03, 0.20, 0.10), 0.055, 0.075)):
                    d = sculpt.melt(d, sculpt.limb(P, a, b, r0, r1) + cloth, 0.03)
            else:
                d = sculpt.melt(d, sculpt.limb(P, (0.03, 0.13, 0.10), (0.12, 0.10, -0.10), 0.075, 0.05) + cloth, 0.03)
            # What each sits among: a heap of tools or of books.
            d = sculpt.melt(d, sculpt.egg(P, (-0.05, 0.06, 0.12), (0.16, 0.10, 0.17)) + 0.018 * np.sin(z * 45) * np.sin(x * 50), 0.03)
            return np.maximum(d, -v)
        return sculpt.cutdown(*sculpt.net(field, (-0.26, -0.02, -0.42), (0.32, 0.70, 0.40), 0.0115), 1700)

    def beside(shape, at, size, turn, mirror, lean):
        points, faces = shape
        co, si = math.cos(turn) * size, math.sin(turn) * size
        e = -1 if mirror else 1
        verts = []
        for x, v, z in points:
            z *= e
            v2 = v + abs(z) * 0 - lean * (-z)           # (Sloping with the gable it sits on.)
            verts.append((at[0] + x * co - z * si, at[1] + v2 * size, at[2] + x * si + z * co))
        k.add(carved, verts, [tuple(f[::e]) for f in faces], 55)

    # (Hercules on the west side, to the left of whoever looks up at them; Minerva on the east.)
    beside(seated(False), N(4.9, y(39.4), 0.2), 7.6, front, True, 0.42)
    beside(seated(True), N(-4.9, y(39.4), 0.2), 7.6, front, False, -0.42)

    # The roofs: grey copper sheets low behind the front, the long green one with its crest over the concourse.
    def hip(m, x0, x1, z0, z1, v0, v1, t):
        k.grid(m, [[(x0, y(v0), z0), (x1, y(v0), z0), (x1, y(v0), z1), (x0, y(v0), z1)], [(x0 + t, y(v1), z0 + t), (x1 - t, y(v1), z0 + t), (x1 - t, y(v1), z1 - t), (x0 + t, y(v1), z1 - t)]], True, 20)
        k.poly(m, *[(x, y(v1), z) for x, z in ((x0 + t, z0 + t), (x1 - t, z0 + t), (x1 - t, z1 - t), (x0 + t, z1 - t))])

    lead = mat("gct_lead", 0x8E9A94, 0.8)
    k.poly(lead, *[(x, y(attic - 0.3), z) for x, z in ((A0 + 0.9, -B + 0.9), (back, -B + 0.9), (back, B - 0.9), (A0 + 0.9, B - 0.9))])
    hip(lead, A0 + 3.0, -13.0, -41.0, 41.0, attic - 0.3, 40.6, 7.0)
    hip(copper, -12.0, 40.0, -42.0, 42.0, attic - 0.3, 44.8, 13.0)
    for x, z0, z1 in ((-29.0 + 3.0, -34.0, 34.0), (1.0, -29.0, 29.0)):
        v = 40.6 if x < -10 else 44.8
        k.box(copper, (0.7, 0.7, z1 - z0), (x, y(v), 0))
        for i in range(round((z1 - z0) / 1.6)):
            k.box(copper, (0.35, 0.55, 0.8), (x, y(v + 0.7), z0 + 0.8 + 1.6 * i))
    # The commodore in bronze before the middle window, and the iron eagle on the corner of the terrace.
    k.box(trim, (1.9, 1.7, 1.9), (0, y(low), 3.1), facing(A1, 0, -1, 0))
    statue(k, bronze, facing(A1, 0, -1, 0)(0, y(low + 1.7), 3.1), 2.9, None, False, "cloak", 700)
    E = Frame((-48.6, 0, -57.0), (0.72, -0.69), (-0.69, -0.72))
    k.turned(trim, [(0.9, y(7.3)), (0.9, y(8.4)), (0.55, y(8.6))], 10, (-48.6, 0, -57.0))
    k.ball(bronze, 0.62, (-48.6, y(9.1), -57.0), (1, 1, 1), 10, 7)
    eagle(k, bronze, E, y(9.6), 1.5)
    return k.node("grand-central", 6.0, 0.5, 14, False)

"""The North Shore's sulphur terminal for City Drive, and the geared bulk carrier that loads there.
  python sulphur.py OUT vancouver-sulphur|port-bulker [preview]
The terminal: x east, z south of 49.3115, -123.1130, y 0 its ground (4 m over the sea); the ship: +x the bow, y 0 the water. Metres.
Where each thing stands and how high is off Canada's 1 m lidar; what each looks like is off photos, looked at only. No names."""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import Kit, shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402
import portkit  # noqa: E402
from portkit import plates, shell, stage  # noqa: E402

GROUND = 4.0
whole = portkit.bar


def bar(k, m, a, b, w, h=None):
    """portkit's, but a thin one's ends are left open: they're inside what it meets."""
    if max(w, h or w) > 0.6:
        return whole(k, m, a, b, w, h)
    a, b = np.array(a, float), np.array(b, float)
    d = (b - a) / np.linalg.norm(b - a)
    s = np.cross(d, (0, 1.0, 0) if abs(d[1]) < 0.95 else (1.0, 0, 0))
    s /= np.linalg.norm(s)
    up = np.cross(s, d)
    h = h or w
    r = [s * x * w / 2 + up * y * h / 2 for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    k.add(m, [tuple(a + q) for q in r] + [tuple(b + q) for q in r], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)])


portkit.bar = bar                                                                            # (its railings too)


def guard(k, m, pts, every=3.0):
    portkit.guard(k, m, pts, every * 1.5)


# The conveyors' galleries: from and to ( x, z, how high over the sea their roofs are ), as the lidar has them.
RUNS = [((-417, -62, 47), (-404, 72, 28)), ((-404, 77, 27), (-456, 83, 20)), ((-458, 80, 20), (-463, 12, 8)), ((-400, 76, 18), (-280, 103, 28)), ((-385, 84, 8), (-281, 168, 31)),
        ((-277, 107, 16), (-243, 233, 29)), ((-274, 168, 25), (-157, 115, 33)), ((-276, 174, 18), (-233, 306, 40)), ((-282, 172, 15), (-391, 211, 30)), ((-420, 151, 22), (-397, 208, 30)), ((-283, 168, 13), (-418, 149, 24))]
# Its towers: middle, how wide, how high over the sea.
TOWERS = [(-418, -66, 9, 50), (-404, 76, 9, 30), (-458, 83, 7, 23), (-278, 104, 9, 31), (-278, 170, 10, 34), (-394, 212, 9, 32), (-421, 148, 7, 24), (-243, 236, 7, 31), (-154, 112, 10, 36), (-133, 311, 9, 35), (-231, 312, 8, 43)]
BERTH = [(-520, 152), (-322, 262), (-122, 372), (-86, 386)]


def heap_paint():
    """Raked sulphur: bright, streaked down where it has slid, crusted paler and greyer in drifts."""
    rnd = np.random.default_rng(12)
    N = 512
    base = np.ones((N, N, 3)) * rgb(0xe2ca40)
    streak = noise((N, N), 70, 5, rnd)
    base *= (1 + 0.06 * streak + 0.05 * noise((N, N), 6, 6, rnd) + 0.05 * noise((N, N), 90, 90, rnd))[..., None]
    crust = np.clip(noise((N, N), 50, 34, rnd) - 0.55, 0, 1)
    base += (rgb(0xefe49a) - base) * (crust * 0.7)[..., None]
    dirt = np.clip(noise((N, N), 24, 60, rnd) - 0.9, 0, 1)
    base += (rgb(0xb59d2c) - base) * (dirt * 0.6)[..., None]
    return picture("ns_heap", np.clip(base, 0, 1), 0.95)


def ribbed(name, colour, seam=0):
    """Corrugated steel, its sheets' joins and a little rust under them."""
    rnd = np.random.default_rng(5)
    N = 256
    y, x = np.mgrid[0:N, 0:N]
    t = 1 + 0.1 * np.sin(y / N * 2 * math.pi * 16) if seam else 1 + 0.09 * np.sin(x / N * 2 * math.pi * 16)
    t = t * (1 + 0.05 * noise((N, N), 60, 14, rnd))
    t = np.where((y % 64 < 1.5) | (x % 128 < 1.5), t * 0.82, t)
    c = np.ones((N, N, 3)) * rgb(colour) * t[..., None]
    c += (rgb(0x7d5a3c) - c) * (np.clip(noise((N, N), 40, 4, rnd) - 1.0, 0, 1) * 0.4)[..., None]
    return picture(name, np.clip(c, 0, 1), 0.6, 0.1)


def terminal(name):
    k, roll = Kit(), random.Random(4)
    m = lambda n, *a: mat("nt_" + n, *a)  # noqa: E731
    blue, pale, dark, grey, yellow = m("blue", 0x5f9dbd, 0.6, 0.1), m("roofing", 0x86b7cc, 0.6, 0.1), m("dark", 0x2c2f33, 0.75), m("grey", 0x9a9d9a, 0.85), m("yellow", 0xdcae2c, 0.6)
    brown, conc, dusty = m("loader", 0x4a4641, 0.7, 0.1), m("conc", 0xa7a397, 0.95), m("dusty", 0xd9c95e, 0.95)
    silo, vat, shed = Skin(ribbed("ns_silo", 0x8fbccb, 1), 6.0), Skin(ribbed("ns_vat", 0xe6e8e4, 1), 9.0), Skin(ribbed("ns_shed", 0x5e96b2), 6.0)
    G = lambda y: y - GROUND  # noqa: E731

    def round_wall(s, x, z, r, y0, y1, n=20):
        for i in range(n):
            a, b = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
            s.poly((x + r * math.cos(b), y0, z + r * math.sin(b)), (x + r * math.cos(a), y0, z + r * math.sin(a)), (x + r * math.cos(a), y1, z + r * math.sin(a)), (x + r * math.cos(b), y1, z + r * math.sin(b)))

    def truss(a, b, wide=1.7, high=3.0, bay=5.0, roofed=True):
        """A conveyor's gallery: two latticed sides, a plate under and a curved roof over. a, b: the middle of its floor."""
        a, b = np.array(a, float), np.array(b, float)
        d = b - a
        long = np.linalg.norm(d)
        d /= long
        side = np.array((-d[2], 0, d[0]))
        side /= np.linalg.norm(side)
        up = np.array((0, 1.0, 0))
        n = max(2, round(long / bay))
        for s in (-1, 1):
            o = side * s * wide
            for h in (0.0, high):
                bar(k, blue, a + o + up * h, b + o + up * h, 0.26)
            bar(k, pale, a + o + up * 1.15, b + o + up * 1.15, 0.1)
            for i in range(n + 1):
                p = a + d * long * i / n + o
                bar(k, blue, p, p + up * high, 0.17)
                if i < n:
                    q = a + d * long * (i + 1) / n + o
                    lo, hi = (p, q + up * high) if i % 2 else (q, p + up * high)
                    bar(k, blue, lo, hi, 0.13)
        k.poly(grey, *(tuple(p) for p in (a - side * wide, a + side * wide, b + side * wide, b - side * wide)))
        k.poly(grey, *(tuple(p) for p in (b - side * wide, b + side * wide, a + side * wide, a - side * wide)))
        bar(k, dark, a + up * 0.95 - side * 0.35, b + up * 0.95 - side * 0.35, 1.5, 0.2)
        if roofed:
            rows = [[tuple(p + side * wide * 1.08 * c + up * (high + 0.55 * h)) for c, h in ((-1, 0), (-0.55, 0.8), (0, 1.0), (0.55, 0.8), (1, 0))] for p in (a, b)]
            for j in range(4):
                k.poly(pale, rows[0][j], rows[0][j + 1], rows[1][j + 1], rows[1][j])
                k.poly(pale, rows[1][j], rows[1][j + 1], rows[0][j + 1], rows[0][j])
        return a, b, side

    def trestle(x, z, side, top, foot=0.0, spread=0.09):
        """Two latticed legs under a gallery, leaning out to their feet."""
        w0, w1 = 1.7, 1.7 + spread * (top - foot)
        s = np.array(side, float)
        c = np.array((x, 0, z), float)
        f = np.array((s[2], 0, -s[0]))
        legs = []
        for q in (-1, 1):
            p, t = c + s * q * w1 + (0, foot, 0), c + s * q * w0 + (0, top, 0)
            bar(k, blue, p, t, 0.55)
            k.box(conc, (1.6, 0.8, 1.6), (p[0], foot - 0.2, p[2]))
            legs.append((p, t))
        n = max(2, round((top - foot) / 5.5))
        for i in range(n):
            a0, a1 = legs[0][0] + (legs[0][1] - legs[0][0]) * i / n, legs[0][0] + (legs[0][1] - legs[0][0]) * (i + 1) / n
            b0, b1 = legs[1][0] + (legs[1][1] - legs[1][0]) * i / n, legs[1][0] + (legs[1][1] - legs[1][0]) * (i + 1) / n
            bar(k, blue, a1, b1, 0.24)
            bar(k, blue, *((a0, b1) if i % 2 else (b0, a1)), 0.2)
        return f

    def tower(x, z, w, top, clad=0.35, foot=0.0):
        """A transfer tower: an open steel frame, floors with rails, the top part clad."""
        h = top - foot
        r = w / 2
        n = max(2, round(h / 5.2))
        for i in (-1, 1):
            for j in (-1, 1):
                bar(k, blue, (x + i * r, foot, z + j * r), (x + i * r, top, z + j * r), 0.42)
                k.box(conc, (1.5, 0.7, 1.5), (x + i * r, foot - 0.2, z + j * r))
        for q in range(1, n + 1):
            y = foot + h * q / n
            for i in (-1, 1):
                bar(k, blue, (x - r, y, z + i * r), (x + r, y, z + i * r), 0.3)
                bar(k, blue, (x + i * r, y, z - r), (x + i * r, y, z + r), 0.3)
                y0 = foot + h * (q - 1) / n
                if y0 > top - min(7.5, h * clad) - 2.0:
                    continue
                bar(k, blue, (x - r * i, y0, z + i * r), (x + r * i, y, z + i * r), 0.2)
                bar(k, blue, (x + i * r, y0, z + r * i), (x + i * r, y, z - r * i), 0.2)
            stage(k, grey, yellow, x - r - 0.9, x + r + 0.9, y, z - r - 0.9, z + r + 0.9)
        y0 = top - h * clad
        shed.walls([(x - r - 0.1, z - r - 0.1), (x + r + 0.1, z - r - 0.1), (x + r + 0.1, z + r + 0.1), (x - r - 0.1, z + r + 0.1)][::-1], max(y0, top - 7.5), top)
        k.box(pale, (w + 0.7, 0.25, w + 0.7), (x, top, z))
        k.box(dark, (1.5, 1.4, 2.0), (x + r * 0.3, top + 0.25, z - r * 0.2))
        for i in range(n):                                                                       # its stairs, up one side
            a = foot + h * i / n
            bar(k, yellow, (x + r + 1.6, a, z + (r if i % 2 else -r)), (x + r + 1.6, a + h / n, z - (r if i % 2 else -r)), 0.85, 0.16)

    # The tall ribbed silos in a row, their caps, and the gallery along the tops.
    for i in range(10):
        t = i / 9
        x, z = -419 + 17 * t, -143 + 151 * t
        round_wall(silo, x, z, 7.9, 0.0, G(33.5), 22)
        k.turned(pale, [(8.1, G(33.4)), (7.9, G(33.9)), (1.4, G(37.0)), (0.0, G(37.0))], 22, (x, 0, z))
        k.turned(blue, [(7.98, 0.0), (7.98, 1.0)], 22, (x, 0, z))
        for a in range(6):
            b = 2 * math.pi * a / 6
            k.box(blue, (0.3, G(33.4), 0.3), (x + 8.0 * math.cos(b), 0, z + 8.0 * math.sin(b)))
    truss((-419.5, G(36.2), -147), (-401.5, G(36.2), 12), 1.9, 2.8, 5.3)
    # The great white one: its rings, its cone, and the works on its crown.
    x, z = -360, -8
    round_wall(vat, x, z, 18.9, 0.0, G(38.0), 48)
    for y in (6.0, 9.5, 37.2):
        k.turned(grey, [(18.9, y - (4 if y > 30 else 0)), (19.3, y - (4 if y > 30 else 0)), (19.3, y + 0.5 - (4 if y > 30 else 0)), (18.9, y + 0.5 - (4 if y > 30 else 0))], 48, (x, 0, z))
    k.turned(pale, [(19.4, G(37.9)), (19.2, G(38.4)), (10.5, G(43.6)), (3.4, G(47.4)), (0, G(47.6))], 48, (x, 0, z), angle=20)
    k.turned(blue, [(3.0, G(47.0)), (3.0, G(52.0)), (3.3, G(52.0)), (0, G(53.4))], 16, (x, 0, z))
    guard(k, yellow, [(x + 19.1 * math.cos(a * math.pi / 12), G(38.3), z + 19.1 * math.sin(a * math.pi / 12)) for a in range(25)], 5.2)
    bar(k, yellow, (x + 19.4, 0, z), (x + 19.4, G(39), z), 0.7, 0.25)
    # The conveyors on their trestles, and the towers they meet at.
    for a, b in RUNS:
        p, q, side = truss((a[0], G(a[2]) - 3.6, a[1]), (b[0], G(b[2]) - 3.6, b[1]))
        long = math.dist(a[:2], b[:2])
        n = max(1, round(long / 32))
        for i in range(n):
            t = (i + 0.5) / n if n > 1 else 0.5
            c = p + (q - p) * t
            if c[1] > 3.0:
                trestle(c[0], c[2], side, c[1])
    for x, z, w, top in TOWERS:
        tower(x, z, w, G(top))
    # The stacking gallery, high over the heaps, on its two towers with the chutes sulphur falls down.
    p, q, side = truss((-154, G(30.4), 116), (-133, G(30.4), 307), 2.6, 3.4, 4.6)
    for t in (0.17, 0.42, 0.66, 0.86):
        c = p + (q - p) * t
        trestle(c[0], c[2], side * 1.0, c[1], 0.0, 0.16)
        for s in (-1, 1):
            k.turned(dusty, [(1.25, 2.0), (1.25, c[1]), (0, c[1])], 10, (c[0] + side[0] * s * 1.9, 0, c[2] + side[2] * s * 1.9))
    # The heaps: each as it falls from the chutes, at its own steep, its foot run out.
    heap = Skin(heap_paint(), 26.0)
    for (cx, cz, rx, rz, top, ridge) in ((-146, 146, 36, 35, 23.0, 5.0), (-140, 246, 41, 48, 27.0, 22.0)):
        A, R = 56, 15
        phase = [roll.uniform(0, 6.28) for _ in range(6)]

        def spot(i, j):
            a, r = 2 * math.pi * i / A, j / R
            run = 1 + 0.045 * math.sin(3 * a + phase[0]) + 0.035 * math.sin(5 * a + phase[1]) + 0.02 * math.sin(11 * a + phase[2])
            x, z = math.cos(a) * rx * r * run, math.sin(a) * rz * r * run
            off = math.hypot(x, max(0.0, abs(z) - ridge * (1 - r * 0.4)) if ridge else z)
            edge = math.hypot(math.cos(a) * rx * run, max(0.0, abs(math.sin(a) * rz * run) - ridge * 0.6))
            f = max(0.0, 1 - off / edge)
            y = top * (f ** 1.08) * (1 - 0.06 * math.exp(-off / 5)) + 0.5 * math.sin(7 * a + phase[3] + r * 4) * f * (1 - f) * 2.4
            return (cx + x + (z * 0.1), y - 0.12, cz + z)
        for i in range(A):
            for j in range(R):
                q4 = [spot(i, j), spot(i, j + 1), spot(i + 1, j + 1), spot(i + 1, j)]
                if j == 0:
                    q4 = [q4[0], q4[1], q4[2]]
                n = len(heap.pts)
                heap.pts += q4
                heap.at += [((ii % (A + 1)) / A * 8, 1 - jj / R * 1.6) for ii, jj in ((i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j))][:len(q4)]
                heap.faces.append(tuple(range(n, n + len(q4)))[::-1])
        for _ in range(26):                                                                     # lumps rolled out round its foot
            a = roll.uniform(0, 6.28)
            r = roll.uniform(0.98, 1.09)
            k.ball(dusty, roll.uniform(0.25, 0.7), (cx + math.cos(a) * rx * r, 0.1, cz + math.sin(a) * rz * r), (1, 0.7, 1), 6, 4)
    # Two shiploaders: each turns about its seat on the bank, its outer end on a curved track on piles in the water.
    for (x, z, aim, long, top) in ((-394, 212, 118, 62, 30.0), (-226, 316, 38, 40, 33.0)):
        a = math.radians(aim)
        d = np.array((math.cos(a), 0, math.sin(a)))
        s = np.array((-d[2], 0, d[0]))
        c = np.array((x, 0, z), float)
        y = G(top) - 9.0
        far = c + d * long * 0.62
        for q in (-1, 1):
            for (u, w) in ((0, 0.62), (0.62, 1.12)):
                bar(k, brown, c + d * long * u + s * q * 2.6 + (0, y, 0), c + d * long * w + s * q * 2.6 + (0, y + (2.2 if u else 0), 0), 0.5, 0.7)
                bar(k, brown, c + d * long * u + s * q * 2.6 + (0, y + 3.4, 0), c + d * long * w + s * q * 2.6 + (0, y + 3.4 + (1.2 if u else 0), 0), 0.4)
            for i in range(12):
                t0, t1 = i / 12 * 1.12, (i + 1) / 12 * 1.12
                lift = lambda t: 2.2 * max(0.0, t - 0.62) / 0.5  # noqa: E731
                bar(k, brown, c + d * long * t0 + s * q * 2.6 + (0, y + lift(t0) + (3.2 if i % 2 else 0), 0), c + d * long * t1 + s * q * 2.6 + (0, y + lift(t1) + (0 if i % 2 else 3.2), 0), 0.22)
            for e in (-1, 1):
                foot = far + s * q * 4.2 + d * e * 2.6
                bar(k, brown, (foot[0], -GROUND + 6.4, foot[2]), tuple(far + s * q * 2.6 + d * e * 1.2 + (0, y, 0)), 0.6)
                k.box(dark, (1.8, 1.0, 1.8), (foot[0], -GROUND + 5.3, foot[2]))
        bar(k, dark, c + d * 2 + (0, y + 1.4, 0), c + d * long * 1.08 + (0, y + 2.9, 0), 1.8, 0.3)
        mast = far + (0, y + 16.0, 0)
        for q in (-1, 1):
            bar(k, brown, far + s * q * 2.6 + (0, y + 3.4, 0), mast + s * q * 0.7, 0.5)
            bar(k, brown, far - d * 9 + s * q * 2.6 + (0, y + 3.4, 0), mast + s * q * 0.7, 0.4)
            bar(k, dark, mast + s * q * 0.7, c + d * long * 1.08 + s * q * 2.4 + (0, y + 5.0, 0), 0.14)
            bar(k, dark, mast + s * q * 0.7, c + d * 3 + s * q * 2.4 + (0, y + 3.6, 0), 0.14)
        k.box(blue, (6.0, 3.0, 4.4), tuple(far - d * 5 + (0, y + 3.6, 0)))
        k.box(pale, (6.4, 0.3, 4.8), tuple(far - d * 5 + (0, y + 6.6, 0)))
        tip = c + d * long * 1.08 + (0, y + 2.4, 0)
        k.pipe(yellow, [tuple(tip), tuple(tip - (0, 9.5, 0))], [1.0, 0.75], 10)
        k.box(m("cab", 0xe4e5e0, 0.6), (2.2, 2.3, 2.2), tuple(c + d * long * 0.98 + s * 3.8 + (0, y + 0.4, 0)))
        # The curved track.
        r = long * 0.62
        n = 16
        for i in range(n):
            a0, a1 = a + math.radians(-52 + 104 * i / n), a + math.radians(-52 + 104 * (i + 1) / n)
            for w in (-3.0, 3.0):
                p0, p1 = [(x + (r + w * 0.9) * math.cos(b), -GROUND + 4.6, z + (r + w * 0.9) * math.sin(b)) for b in (a0, a1)]
                bar(k, conc, p0, p1, 1.5, 1.1)
            for w in (-3.0, 3.0):
                k.pipe(brown, [(x + (r + w) * math.cos(a0), -GROUND - 5.0, z + (r + w) * math.sin(a0)), (x + (r + w) * math.cos(a0), -GROUND + 4.2, z + (r + w) * math.sin(a0))], 0.42, 6)
    # The berth: a catwalk from dolphin to dolphin along the face the ships lie at.
    for a, b in zip(BERTH, BERTH[1:]):
        long = math.dist(a, b)
        u = ((b[0] - a[0]) / long, (b[1] - a[1]) / long)
        v = (-u[1], u[0])
        y = -GROUND + 5.0
        bar(k, conc, (a[0], y - 0.35, a[1]), (b[0], y - 0.35, b[1]), 2.2, 0.6)
        for s in (-1, 1):
            guard(k, yellow, [(a[0] + v[0] * s, y, a[1] + v[1] * s), (b[0] + v[0] * s, y, b[1] + v[1] * s)], 5.0)
        n = round(long / 26)
        for i in range(n + 1):
            c = (a[0] + u[0] * long * i / n, a[1] + u[1] * long * i / n)
            for s, t in ((-2.2, -2.2), (2.2, -2.2), (2.2, 2.2), (-2.2, 2.2)):
                k.pipe(brown, [(c[0] + u[0] * s + v[0] * t, y - 11, c[1] + u[1] * s + v[1] * t), (c[0] + u[0] * s + v[0] * t, y - 1.2, c[1] + u[1] * s + v[1] * t)], 0.45, 6)
            F = lambda s, h, d, c=c: (c[0] + u[0] * s + v[0] * d, h, c[1] + u[1] * s + v[1] * d)  # noqa: E731
            k.box(conc, (6.6, 1.5, 6.0), (0, y - 1.4, 0), F)
            k.box(dark, (2.0, 2.6, 0.7), (0, y - 3.4, 3.4), F)
            k.pipe(yellow, [F(1.8, y + 0.1, 1.4), F(1.8, y + 0.8, 1.4)], [0.28, 0.4], 8)
    o = join([silo.solid("silos"), vat.solid("vat"), shed.solid("sheds"), heap.solid("heaps"), k.node("kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 7.0, 0.55, 10, True)
    return o


def bulker(name):
    """190 m, five holds and four cranes of her own between them, the house right aft."""
    L, B, D = 190.0, 30.4, 11.0
    k = Kit()
    m = lambda n, *a: mat("pb_" + n, *a)  # noqa: E731
    hull = Skin(plates("pb_side", 0xb9bcb8, 0x24507f), 1.0)
    white, dark, deck, grey, pane = m("white", 0xe9e9e4, 0.5), m("dark", 0x23262a, 0.7), m("deck", 0x6f8f8b, 0.85), m("grey", 0x8b9196, 0.7, 0.2), m("pane", 0x24333d, 0.2, 0.3)
    buff, hatch, orange, red, side = m("crane", 0xdba24f, 0.55), m("hatch", 0x76a59f, 0.8), m("boat", 0xe0581f, 0.5), m("funnel", 0x9c2c2a, 0.5), m("plain", 0xb9bcb8, 0.55)
    A, F = -L / 2, L / 2
    wide, deck_at, rim = shell(k, hull, deck, side, L, B, D, 62.0)
    for z in (-9, 0, 9):
        k.box(dark, (0.12, 1.7, 3.6), (A - 0.02, 7.8, z))
    for s in (-1, 1):
        guard(k, white, [(x, y, s * (w - 0.15)) for x, y, w in rim if x < F - 34], 6.0)
        for a, b in zip(rim, rim[1:]):
            if a[0] >= F - 34 and a[2] > 0.3:
                k.poly(side, (a[0], a[1] - 0.1, s * a[2]), (b[0], b[1] - 0.1, s * b[2]), (b[0] + 0.3, b[1] + 1.2, s * (b[2] + 0.15)), (a[0] + 0.2, a[1] + 1.2, s * (a[2] + 0.15)))
                k.poly(side, (a[0] + 0.2, a[1] + 1.2, s * (a[2] + 0.13)), (b[0] + 0.3, b[1] + 1.2, s * (b[2] + 0.13)), (b[0], b[1] - 0.1, s * (b[2] - 0.05)), (a[0], a[1] - 0.1, s * (a[2] - 0.05)))
        k.box(dark, (2.0, 0.5, 0.5), (F - 8.4, 6.6, s * 3.4))
    k.pipe(white, [(F - 12, 14.0, 0), (F - 12, 25, 0)], [0.4, 0.18], 6)
    for z in (-4, 4):
        k.pipe(grey, [(F - 18, 14.6, z - 1.3), (F - 18, 14.6, z + 1.3)], 0.8, 8)
    holds = [A + 46 + 26.4 * i for i in range(5)]
    for i, x in enumerate(holds):                                                               # the coamings, their covers rolled back to each side
        long = 18.4 if i < 4 else 15.5
        w = 15.6 if i < 4 else 12.0
        for z in (-w / 2, w / 2):
            k.box(hatch, (long, 1.9, 0.4), (x, D - 0.05, z))
            k.box(hatch, (long + 0.6, 0.9, 6.4), (x, D + 1.95, z + math.copysign(3.5, z)))
            for q in range(7):
                k.box(grey, (0.3, 1.9, 0.9), (x + (q - 3) * long / 7, D - 0.05, z + math.copysign(0.6, z)))
            for q in range(5):
                k.box(grey, (0.25, 0.18, 6.4), (x + (q - 2) * long / 5, D + 2.85, z + math.copysign(3.5, z)))
        for q in (-long / 2, long / 2):
            k.box(hatch, (0.4, 1.9, w), (x + q, D - 0.05, 0))
        k.poly(dark, (x - long / 2, D + 0.2, -w / 2), (x - long / 2, D + 0.2, w / 2), (x + long / 2, D + 0.2, w / 2), (x + long / 2, D + 0.2, -w / 2))
    for i in range(4):                                                                          # her cranes, jibs laid along the deck but the third's
        x = (holds[i] + holds[i + 1]) / 2
        k.turned(buff, [(1.9, D), (1.9, D + 9.6), (2.3, D + 10.2), (2.3, D + 11.0)], 16, (x, 0, 0))
        k.box(buff, (4.2, 10.0, 4.4), (x, D + 11.0, 0), None, 0.72)
        k.box(buff, (2.6, 1.6, 4.6), (x + 0.3, D + 21.0, 0))
        k.box(white, (1.6, 2.2, 1.8), (x - 2.4, D + 12.6, 2.2))
        k.box(pane, (1.66, 1.2, 1.86), (x - 2.5, D + 13.2, 2.2))
        up = i == 2
        root = np.array((x - 2.2, D + 12.4, 0))
        tip = root + (np.array((-15.5, 22.0, 0)) if up else np.array((-23.8, 0.4, 0)))
        for s in (-1, 1):
            bar(k, buff, root + (0, 0, s * 1.5), tip + (0, 0, s * 0.6), 0.7, 0.9)
            bar(k, dark, (x, D + 22.2, s * 0.8), tip + (0, 0.6, s * 0.5), 0.09)
        for q in range(1, 6):
            t = q / 6
            p = root + (tip - root) * t
            bar(k, buff, p - (0, 0, 1.5 - 0.9 * t), p + (0, 0, 1.5 - 0.9 * t), 0.35)
        if up:
            bar(k, dark, tip, tip - (0, 15, 0), 0.1)
            k.box(dark, (0.9, 1.6, 0.9), tuple(tip - (0, 16.4, 0)))
    house = A + 21.0
    y = D
    for i in range(5):
        d = 14.0 - i * 0.7
        w = 27.0 if i == 0 else 20.0
        k.box(white, (d, 2.75, w), (house, y, 0))
        k.box(white, (d + 1.6, 0.14, w + 1.8), (house, y + 2.7, 0))
        for s in (-1, 1):
            n = int(w / 2.6)
            for j in range(n):
                k.box(pane, (0.1, 0.8, 0.9), (house + s * (d / 2 + 0.02), y + 1.25, (j - (n - 1) / 2) * 2.6))
            for j in range(4):
                k.box(pane, (0.9, 0.8, 0.1), (house + (j - 1.5) * 2.9, y + 1.25, s * (w / 2 + 0.02)))
            guard(k, white, [(house - d / 2 - 0.7, y + 2.84, s * (w / 2 + 0.85)), (house + d / 2 + 0.7, y + 2.84, s * (w / 2 + 0.85))], 2.8)
        y += 2.8
    k.box(white, (8.5, 2.9, 17.0), (house + 1.8, y, 0))
    k.box(pane, (8.6, 1.1, 17.1), (house + 1.8, y + 1.25, 0))
    for s in (-1, 1):
        k.box(white, (3.0, 1.2, 7.0), (house + 4.2, y - 0.1, s * 11.7))
        bar(k, white, (house + 4.2, y, s * 14.4), (house + 4.2, y - 5.6, s * 10.0), 0.8, 1.4)
        z = s * 12.2
        k.pipe(orange, [(house - 4.2, D + 7.0, z), (house - 3.2, D + 6.8, z), (house + 2.0, D + 6.8, z), (house + 3.0, D + 7.2, z)], [0.6, 1.3, 1.3, 0.5], 10)
        for q in (-3.0, 2.0):
            bar(k, white, (house + q, D + 4.4, s * 10.6), (house + q, D + 9.0, s * 12.4), 0.3)
    k.box(white, (9.2, 0.2, 18.0), (house + 1.8, y + 2.9, 0))
    k.pipe(white, [(house + 1, y + 3.0, 0), (house + 1, y + 12, 0)], [0.45, 0.18], 6)
    for q, w in ((5.6, 5.0), (8.2, 3.2)):
        k.box(white, (0.3, 0.25, w), (house + 1, y + q, 0))
    fx = house - 11.0
    k.box(white, (6.6, 13.5, 8.0), (fx, D, 0))
    k.box(white, (5.4, 5.0, 5.6), (fx, D + 13.5, 0))
    k.box(red, (5.5, 1.9, 5.7), (fx, D + 16.0, 0))
    for z in (-1.4, 0, 1.4):
        k.pipe(dark, [(fx, D + 18.4, z), (fx, D + 20.6, z), (fx - 0.6, D + 21.2, z)], 0.4, 8)
    o = join([hull.solid("hull"), k.node("kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 7.0, 0.55, 12, False)
    return o


BUILD = {"vancouver-sulphur": terminal, "port-bulker": bulker}

if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out, name + ".glb"), [BUILD[name](name)])
    if len(sys.argv) > 3:
        if name == "port-bulker":
            look(sys.argv[3], (0, 11, 0), 115, ((40, 10), (90, 5), (125, 22), (300, 14)), 900)
        else:
            look(sys.argv[3], (-290, 5, 130), 300, ((165, 22), (200, 9), (100, 30)), 1000)
            look(sys.argv[3] + "n", (-150, 8, 220), 85, ((190, 8),), 900)

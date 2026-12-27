"""The old shipyard at the foot of Lonsdale, North Vancouver, for City Drive: the yellow crane on its black portal, the red-roofed shops, the arched steel frame
of the building that stood beside them, the restaurant on the point, and the white hotel stepped up behind.
  python shipyards.py OUT lonsdale-shipyards|lonsdale-hotel [preview]
x along compass 123.2, z to the right of that (to the water), from 49.3100, -123.0785; y 0 the ground, 3.8 m over the sea. Metres.
Where each part stands and how high is off Canada's 1 m lidar; what each looks like is off photos, looked at only. No names."""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from brickwork import bar as block, edge  # noqa: E402
from coalport import frame  # noqa: E402
from glasstower import Even, curtain, lid, out, plain, slab  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import Kit, shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402
from sulphur import bar, guard  # noqa: E402

GROUND = 3.8
G = lambda h: h - GROUND  # noqa: E731


def boards(name, colour, ribs, deep, rag=0.05):
    """Painted boards or a steel roof's standing seams, upright, a little weathered; 6 m to the tile."""
    rnd = np.random.default_rng(31)
    N = 512
    y, x = np.mgrid[0:N, 0:N]
    c = np.ones((N, N, 3)) * rgb(colour) * (1 + rag * noise((N, N), 90, 26, rnd) + 0.02 * noise((N, N), 5, 3, rnd))[..., None]
    step = N // ribs
    c = np.where((x % step < 2)[..., None], c * (1 - deep), c)
    c = np.where((x % step == 3)[..., None], np.clip(c * (1 + deep * 0.6), 0, 1), c)
    return picture(name, np.clip(c, 0, 1), 0.8)


def lights(name="ly_lights", trim=0x4a4d4c):
    """Shop windows: small panes in dark steel, dim inside; 4 m to the tile across, 4 up."""
    rnd = np.random.default_rng(13)
    N = 512
    y, x = np.mgrid[0:N, 0:N]
    g = rgb(0x8396a0) + (rgb(0x2b3338) - rgb(0x8396a0)) * np.clip((y % 128) / 128, 0, 1)[..., None] ** 0.8
    each = rnd.uniform(0.72, 1.2, (4, 5))[y // 128, np.minimum(x * 5 // N, 4)]
    g = g * (each * (1 + 0.12 * noise((N, N), 60, 60, rnd)))[..., None]
    g[(y % 128 < 9) | (x % (N / 5) < 9)] = rgb(trim)
    return picture(name, np.clip(g, 0, 1), 0.3)


def crane(k, m, C, turn):
    """The dockyard's crane. C where it turns ( x, z ), `turn` which way its jib points."""
    black, deep, yellow, dull, pane, wire, steel = (m(*a) for a in (("ink", 0x39444f, 0.6, 0.1), ("inky", 0x2b333c, 0.7, 0.1), ("yellow", 0xefc541, 0.55), ("dull", 0xcda335, 0.6), ("pane", 0x2c3a42, 0.2, 0.3), ("wire", 0x4a4d50, 0.6, 0.4), ("wheel", 0x9a9c9c, 0.5, 0.4)))
    foot, top, half0, half1 = 1.7, G(15.2), 5.3, 3.5
    corner = lambda a, b, t: (C[0] + a * (half0 + (half1 - half0) * t), foot + (top - foot) * t, C[1] + b * (half0 + (half1 - half0) * t))  # noqa: E731
    ring = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    for a, b in ring:                                                                        # its four legs, plated and splayed
        bar(k, black, corner(a, b, -0.02), corner(a, b, 1.0), 0.62)
    for (a, b), (c, d) in zip(ring, ring[1:] + ring[:1]):                                    # each side: a post up its middle, the braces crossing it
        mid = lambda t: tuple((p + q) / 2 for p, q in zip(corner(a, b, t), corner(c, d, t)))  # noqa: E731,B023
        bar(k, black, mid(0.0), mid(1.0), 0.42)
        for t in (0.0, 0.33, 0.62):
            bar(k, black, corner(a, b, t), corner(c, d, t), 0.36, 0.5 if t else 0.7)
        for e in ((a, b), (c, d)):
            for p, q in ((corner(*e, 0.0), mid(0.30)), (mid(0.30), corner(*e, 0.62)), (corner(*e, 0.62), mid(0.90)), (mid(0.90), corner(*e, 1.0))):
                bar(k, black, p, q, 0.34)
        for t in (0.30, 0.90):                                                               # the plates the braces meet on
            p = mid(t)
            k.box(deep, (1.3 if b == d else 0.5, 1.3, 0.5 if b == d else 1.3), (p[0], p[1] - 0.65, p[2]))
    for t in (0.33, 0.62):                                                                   # braced across inside, too
        bar(k, deep, corner(-1, -1, t), corner(1, 1, t), 0.22)
        bar(k, deep, corner(-1, 1, t), corner(1, -1, t), 0.22)
    for a, b in ring:                                                                        # its bogies on the old rails
        x, _, z = corner(a, b, 0)
        k.box(yellow, (1.0, 0.62, 3.7), (x, 0.85, z))
        k.box(dull, (1.35, 0.7, 1.5), (x, 1.2, z))
        k.box(yellow, (1.2, 0.45, 0.9), (x, 0.75, z - 1.5))
        k.box(yellow, (1.2, 0.45, 0.9), (x, 0.75, z + 1.5))
        for q in (-1.6, -0.62, 0.62, 1.6):
            k.pipe(steel, [(x - 0.42, 0.52, z + q), (x + 0.42, 0.52, z + q)], 0.42, 10)
        k.ball(steel, 0.42, (x, 2.1, z), segs=8, rings=5)
    # The platform, the ring it turns on.
    k.box(deep, (8.2, 0.7, 8.2), (C[0], top - 0.1, C[1]))
    r = 4.5
    pts = [(C[0] + a * r, top + 0.62, C[1] + b * r) for a, b in ring]
    k.box(black, (2 * r + 0.3, 0.12, 2 * r + 0.3), (C[0], top + 0.52, C[1]))
    guard(k, black, pts + pts[:1], 1.6)
    k.pipe(deep, [(C[0], top + 0.5, C[1]), (C[0], top + 1.35, C[1])], 3.2, 20)
    F = frame(C, turn)
    base = top + 1.35
    # Its house: a low front with the driver's window, a taller back under a round roof, hung out behind and lower than the platform.
    def body(s0, s1, y0, y1, w, up=0.0, front=0.0):
        """A steel box along its own axis; `up` how much its roof rounds, `front` how far its nose is cut back below."""
        n = 6 if up else 1
        arc = [(-w + 2 * w * i / n, y1 + up * (1 - (2 * i / n - 1) ** 2)) for i in range(n + 1)]
        for d in (-w, w):
            q = [F(s0, y0, d), F(s1 - front, y0, d), F(s1, y0 + front, d), F(s1, y1, d), F(s0, y1, d)]
            k.poly(yellow, *(q if d > 0 else q[::-1]))
        for (d0, h0), (d1, h1) in zip(arc, arc[1:]):
            k.poly(yellow, F(s0, h0, d0), F(s0, h1, d1), F(s1, h1, d1), F(s1, h0, d0))
        k.poly(yellow, *([F(s0, y0, -w), F(s0, y0, w)] + [F(s0, h, d) for d, h in arc[::-1]]))
        k.poly(yellow, *([F(s1, y0 + front, w), F(s1, y0 + front, -w)] + [F(s1, h, d) for d, h in arc]))
        k.poly(deep, F(s1 - front, y0, -w), F(s1 - front, y0, w), F(s0, y0, w), F(s0, y0, -w))
    body(-9.0, -5.4, base - 2.3, base + 3.9, 2.35, 0.75)                                      # the ballast at its tail
    body(-5.4, -0.4, base, base + 3.9, 2.35, 0.75)
    body(-0.4, 6.6, base, base + 3.0, 2.1, 0.0, 0.5)
    for d in (-1, 1):
        for s, y, w, h in ((-3.4, 1.7, 1.5, 1.3), (1.6, 1.3, 1.2, 1.2), (5.5, 1.5, 1.5, 1.1)):
            e = (2.35 if s < -0.4 else 2.1) + 0.03
            q = [F(s - w / 2, base + y, d * e), F(s + w / 2, base + y, d * e), F(s + w / 2, base + y + h, d * e), F(s - w / 2, base + y + h, d * e)]
            k.poly(pane, *(q if d > 0 else q[::-1]))
            bar(k, dull, F(s, base + y, d * (e + 0.02)), F(s, base + y + h, d * (e + 0.02)), 0.08)
        for s in (-8.8, -7.1, -5.5):                                                         # its plates' ribs
            bar(k, dull, F(s, base - 2.2, d * 2.38), F(s, base + 3.9, d * 2.38), 0.12)
        guard(k, yellow, [F(-0.2, base + 0.1, d * 3.0), F(3.4, base + 0.1, d * 3.0)], 1.0)
        bar(k, dull, F(-0.4, base, d * 2.6), F(3.6, base, d * 2.6), 0.9, 0.12)
    q = [F(6.62, base + 1.4, 1.6), F(6.62, base + 1.4, -1.6), F(6.62, base + 2.6, -1.6), F(6.62, base + 2.6, 1.6)]
    k.poly(pane, *q)
    # The leaning frame over it, with a caged ladder up the front, sheaves at its head.
    peak = G(30.6)
    for d in (-1, 1):
        bar(k, yellow, F(4.2, base + 3.0, d * 2.0), F(-1.6, peak, d * 0.7), 0.36, 0.44)
        bar(k, yellow, F(-8.2, base + 2.2, d * 2.4), F(-1.9, peak, d * 0.7), 0.32, 0.4)
    for i in range(6):
        t0, t1 = i / 6, (i + 1) / 6
        at = lambda t, d: F(4.2 - 5.8 * t, base + 3.0 + (peak - base - 3.0) * t, d * (2.0 - 1.3 * t))  # noqa: E731
        bar(k, yellow, at(t1, -1), at(t1, 1), 0.16)
        bar(k, yellow, at(t0, -1 if i % 2 else 1), at(t1, 1 if i % 2 else -1), 0.13)
        for d in (-0.32, 0.32):
            p, q = at(t0, 0), at(t1, 0)
            o = F(0.75, 0, d)
            o = (o[0] - C[0], 0, o[2] - C[1])
            bar(k, yellow, tuple(a + b for a, b in zip(p, o)), tuple(a + b for a, b in zip(q, o)), 0.09)
    k.box(yellow, (1.5, 1.0, 1.5), F(-1.75, peak - 0.6, 0))
    k.pipe(dull, [F(-1.75, peak + 0.55, -0.7), F(-1.75, peak + 0.55, 0.7)], 0.55, 12)
    p = F(-0.2, peak - 1.2, 0)
    bar(k, dull, F(-0.8, peak - 1.2, 0), F(0.7, peak - 1.2, 0), 1.6, 0.1)
    guard(k, yellow, [F(-0.8, peak - 1.15, -0.8), F(0.7, peak - 1.15, -0.8), F(0.7, peak - 1.15, 0.8), F(-0.8, peak - 1.15, 0.8)], 1.6)
    # Its jib: a box of lattice, deep in the middle and drawn in to both ends, a railed walk on top.
    a, b = (6.2, base + 1.2), (28.0, G(37.0))
    n, long = 16, math.dist(a, b)
    ds, dy = (b[0] - a[0]) / long, (b[1] - a[1]) / long
    def on(t, h, d):
        return F(a[0] + (b[0] - a[0]) * t - dy * h, a[1] + (b[1] - a[1]) * t + ds * h, d)
    deepness = lambda t: 0.35 + 1.0 * min(1.0, t / 0.18, (1 - t) / 0.45)  # noqa: E731
    width = lambda t: 1.35 - 0.95 * t  # noqa: E731
    for i in range(n):
        t0, t1 = i / n, (i + 1) / n
        h0, h1, w0, w1 = deepness(t0), deepness(t1), width(t0), width(t1)
        for d in (-1, 1):
            bar(k, yellow, on(t0, 0, d * w0), on(t1, 0, d * w1), 0.2)
            bar(k, yellow, on(t0, h0, d * w0), on(t1, h1, d * w1), 0.2)
            bar(k, yellow, on(t0, 0, d * w0), on(t0, h0, d * w0), 0.1)
            bar(k, yellow, on(t0, 0 if i % 2 else h0, d * w0), on(t1, h1 if i % 2 else 0, d * w1), 0.11)
        for h, g in ((0, 0), (h0, h1)):
            bar(k, yellow, on(t0, h, -w0), on(t0, h, w0), 0.11)
            bar(k, yellow, on(t0, h, -w0 if i % 2 else w0), on(t1, g, w1 if i % 2 else -w1), 0.09)
    for i in range(8):
        t0, t1 = 0.12 + i * 0.105, 0.12 + (i + 1) * 0.105
        if i < 7:
            bar(k, yellow, on(t0, deepness(t0) + 1.0, -0.4), on(t1, deepness(t1) + 1.0, -0.4), 0.06)
        bar(k, yellow, on(t0, deepness(t0), -0.4), on(t0, deepness(t0) + 1.0, -0.4), 0.07)
    k.box(yellow, (0.9, 0.9, 0.9), on(0.985, -0.1, 0))
    k.pipe(dull, [on(0.99, 0.3, -0.35), on(0.99, 0.3, 0.35)], 0.5, 10)
    # Its ropes: the stays with their yellow block, the main hook and the small one.
    head, tip = F(-1.75, peak + 0.8, 0), on(0.97, 0.5, 0)
    at = lambda t, d=0.0: tuple(p + (q - p) * t for p, q in zip(head, tip))  # noqa: E731
    for d in (-0.35, 0.0, 0.35):
        o = F(0, 0, d)
        o = (o[0] - C[0], 0, o[2] - C[1])
        shift = lambda p: tuple(a + b for a, b in zip(p, o))  # noqa: E731,B023
        k.pipe(wire, [shift(at(0)), shift(at(0.4))], 0.045, 3)
        if d:
            k.pipe(wire, [shift(at(0.4)), shift(at(1.0))], 0.045, 3)
    k.box(yellow, (0.8, 0.8, 0.8), tuple(v - (0.4 if i == 1 else 0) for i, v in enumerate(at(0.4))))
    for t, low, size in ((0.955, G(12.0), 0.62), (0.995, G(27.5), 0.4)):
        x, y, z = on(t, 0, 0)
        for d in (-0.12, 0.12):
            k.pipe(wire, [(x + d, y, z), (x + d, low + size, z)], 0.04, 3)
        k.box(yellow, (size, size * 1.6, size), (x, low - size * 0.4, z))
        k.turned(deep, [(0.0, -size * 1.5), (size * 0.34, -size * 1.2), (size * 0.2, -size * 0.4)], 6, (x, low, z))


def yards(name):
    k, roll = Kit(), random.Random(9)
    m = lambda n, *a: mat("ly_" + n, *a)  # noqa: E731
    dark, sash, trim, conc = m("dark", 0x33383a, 0.8), m("sash", 0x4c4f4e, 0.7), m("trim", 0xece6d6, 0.8), m("conc", 0xa9a8a1, 0.95)
    girder, silver, white, blue = m("girder", 0x5a6066, 0.6, 0.2), m("silver", 0xb9bdbd, 0.6, 0.2), m("board", 0xf0f1ee, 0.7), m("stripe", 0x3d78ab, 0.7)
    cloth, rust, seat, deck = m("cloth", 0xb93436, 0.9), m("rust", 0x8a4f33, 0.9), m("seat", 0xc23c3a, 0.8), m("deck", 0x8f8577, 0.95)
    cream, red = Skin(boards("ly_cream", 0xdcd3c1, 16, 0.12), 6.0), Skin(boards("ly_red", 0xc0504a, 12, 0.22, 0.04), 6.0)
    pale, pane = Skin(boards("ly_siding", 0xd5cfc4, 10, 0.09), 6.0), Skin(lights(), 4.0)

    def wall(skin, F, y0, y1, s0=None, s1=None):
        h = F.long / 2
        s0, s1 = -h if s0 is None else s0, h if s1 is None else s1
        skin.poly(F(s1, y0), F(s0, y0), F(s0, y1), F(s1, y1))

    def window(F, s, y, w, h, d=0.05, mullions=0):
        pane.poly(F(s + w / 2, y, d), F(s - w / 2, y, d), F(s - w / 2, y + h, d), F(s + w / 2, y + h, d))
        for e in (-1, 1):
            k.box(sash, (0.14, h + 0.28, 0.16), (s + e * (w / 2 + 0.07), y - 0.14, d), F)
        for e in (y - 0.14, y + h):
            k.box(sash, (w + 0.28, 0.14, 0.16), (s, e, d), F)

    def gabled(x0, x1, xm, z0, z1, west, east, ridge, monitor, over=0.6):
        """A shop: cream boards, a red roof of two unlike slopes, a raised strip of lights along its ridge."""
        for (za, zb), f in (((z0, z0), -1), ((z1, z1), 1)):
            q = [(x0, -0.5, za), (x1, -0.5, za), (x1, east, za), (xm, ridge, za), (x0, west, za)]
            cream.poly(*(q if f > 0 else q[::-1]))
            for a, b, c, d in ((x0, west, xm, ridge), (xm, ridge, x1, east)):                # its barge boards
                bar(k, trim, (a, b - 0.1, za + f * (over + 0.02)), (c, d - 0.1, za + f * (over + 0.02)), 0.14, 0.42)
        wall(cream, edge((x0, z1), (x0, z0)), -0.5, west)
        wall(cream, edge((x1, z0), (x1, z1)), -0.5, east)
        slope = lambda x: west + (ridge - west) * (x - x0) / (xm - x0) if x < xm else east + (ridge - east) * (x1 - x) / (x1 - xm)  # noqa: E731
        a, b = x0 - over, x1 + over
        ya, yb = west - over * (ridge - west) / (xm - x0), east - over * (ridge - east) / (x1 - xm)
        z0, z1 = z0 - over, z1 + over
        red.poly((a, ya, z0), (a, ya, z1), (xm, ridge, z1), (xm, ridge, z0))
        red.poly((xm, ridge, z0), (xm, ridge, z1), (b, yb, z1), (b, yb, z0))
        t = 0.22                                                                             # its thickness, seen from under
        cream.poly((xm, ridge - t, z0), (xm, ridge - t, z1), (a, ya - t, z1), (a, ya - t, z0))
        cream.poly((b, yb - t, z0), (b, yb - t, z1), (xm, ridge - t, z1), (xm, ridge - t, z0))
        for x, y in ((a, ya), (b, yb)):
            k.box(trim, (0.16, 0.3, z1 - z0), (x, y - 0.26, (z0 + z1) / 2))
        w, s0, s1, high = monitor
        for x, f in ((xm - w, -1), (xm + w, 1)):
            F = edge((x, s1), (x, s0)) if f < 0 else edge((x, s0), (x, s1))
            low = slope(x) - 0.1
            wall(cream, F, low, high)
            n = max(2, round((s1 - s0) / 4.2))
            for i in range(n):
                window(F, (i + 0.5) * (s1 - s0) / n - (s1 - s0) / 2, max(low + 0.35, high - 1.25), (s1 - s0) / n - 0.9, 0.85, 0.04)
        for z, f in ((s0, -1), (s1, 1)):
            q = [(xm - w, slope(xm - w) - 0.2, z), (xm + w, slope(xm + w) - 0.2, z), (xm + w, high, z), (xm, high + w * 0.42, z), (xm - w, high, z)]
            cream.poly(*(q if f > 0 else q[::-1]))
        o, e = w + 0.45, high - 0.45 * 0.42
        red.poly((xm - o, e, s0 - 0.4), (xm - o, e, s1 + 0.4), (xm, high + w * 0.42, s1 + 0.4), (xm, high + w * 0.42, s0 - 0.4))
        red.poly((xm, high + w * 0.42, s0 - 0.4), (xm, high + w * 0.42, s1 + 0.4), (xm + o, e, s1 + 0.4), (xm + o, e, s0 - 0.4))
        for z in (s0 - 0.42, s1 + 0.42):
            for q in (-1, 1):
                bar(k, trim, (xm + q * o, e - 0.05, z), (xm, high + w * 0.42 - 0.05, z), 0.12, 0.3)
        return slope

    def brolly(x, z, r=1.5, y=0.0):
        k.pipe(sash, [(x, y, z), (x, y + 2.7, z)], 0.05, 4)
        k.turned(cloth, [(r, y + 2.25), (0.05, y + 2.85)], 8, (x, 0, z), angle=10)
        k.turned(cloth, [(0.05, y + 2.80), (r, y + 2.22)], 8, (x, 0, z), angle=10)
        for i in range(3):
            q = i * 2.1 + x
            k.box(seat, (0.45, 0.45, 0.45), (x + 0.95 * math.cos(q), y, z + 0.95 * math.sin(q)))
        k.box(seat, (0.9, 0.72, 0.9), (x, y, z))

    def awning(F, s, w, y=3.1, reach=1.5):
        q = [F(s + w / 2, y - 0.75, reach), F(s - w / 2, y - 0.75, reach), F(s - w / 2, y, 0.03), F(s + w / 2, y, 0.03)]
        k.poly(cloth, *q)
        k.poly(cloth, *q[::-1])
        for e in (-1, 1):
            q = [F(s + e * w / 2, y - 0.75, reach), F(s + e * w / 2, y - 0.75, 0.03), F(s + e * w / 2, y, 0.03)]
            k.poly(cloth, *q)
            k.poly(cloth, *q[::-1])

    # The long shop on the west: a great window in its south end, its tables out on both sides.
    x0, x1, xm, z0, z1 = -111.5, -96.3, -105.0, 13.0, 72.0
    gabled(x0, x1, xm, z0, z1, G(9.6), G(8.0), G(14.8), (2.6, 24.0, 58.0, G(15.9)))
    south, north, west, east = edge((x1, z1), (x0, z1)), edge((x0, z0), (x1, z0)), edge((x0, z1), (x0, z0)), edge((x1, z0), (x1, z1))
    at = (x0 + x1) / 2
    s = at - (xm - 0.2)                                                                      # (s runs west along this end)
    window(south, s, 0.1, 4.6, 7.4, 0.08)
    k.box(trim, (5.4, 0.35, 0.3), (s, 7.7, 0.05), south)
    for e in (-1.15, 1.15):
        k.box(sash, (0.16, 7.4, 0.14), (s + e, 0.1, 0.1), south)
    window(south, at - (x1 - 2.4), 2.9, 2.6, 1.3)
    window(south, at - (x0 + 1.7), 2.9, 1.6, 1.3)
    window(north, xm - at, 0.1, 4.2, 4.2, 0.08)
    for i in range(12):
        z = z0 + 3.0 + i * 4.8
        for F, t in ((west, (z0 + z1) / 2 - z), (east, z - (z0 + z1) / 2)):
            window(F, t, 2.6, 3.7, 1.45)
            if i % 4 == 1:
                k.box(sash, (1.9, 2.5, 0.12), (t + 0.4, 0, 0.05), F)
            else:
                window(F, t, 0.75, 3.7, 1.5)
            if i % 3 == 0:
                awning(F, t, 3.9, 4.9)
    for i in range(7):
        brolly(x0 - 2.6 - (i % 2) * 2.2, z1 - 4 - i * 4.4)
    for i in range(4):
        brolly(xm - 5.0 + i * 3.7, z1 + 4.6 + (i % 2) * 1.4)
    k.pipe(silver, [(x0 - 5.5, 0, z1 + 1), (x0 - 5.5, 14.5, z1 + 1)], 0.09, 6, 0.05)
    k.pipe(silver, [(x0 - 5.5, 0, z1 - 12), (x0 - 5.5, 14.5, z1 - 12)], 0.09, 6, 0.05)

    # The wide shop beside it: lean-tos under one long roof, a flat-topped piece at its south corner.
    x0, x1, xm, z0, z1 = -90.8, -67.0, -79.2, -1.5, 39.6
    slope = gabled(x0, x1, xm, z0, z1, G(8.6), G(8.2), G(15.0), (2.4, 5.0, 31.0, G(15.6)))
    south, north, west, east = edge((x1, z1), (x0, z1)), edge((x0, z0), (x1, z0)), edge((x0, z1), (x0, z0)), edge((x1, z0), (x1, z1))
    mid = (x0 + x1) / 2
    a, b, z = -90.0, -82.4, 31.0
    for F in (edge((a, z1 + 0.05), (a, z)), edge((b, z1 + 0.05), (a, z1 + 0.05)), edge((a, z), (b, z))):
        wall(cream, F, G(8.6), G(13.4))
    red.poly((a - 0.4, G(13.3), z - 0.4), (a - 0.4, G(13.3), z1 + 0.5), (b, G(13.7), z1 + 0.5), (b, G(13.7), z - 0.4))
    k.box(trim, (b - a + 0.5, 0.35, 0.2), ((a + b) / 2, G(13.05), z1 + 0.42))
    k.box(trim, (0.2, 0.35, z1 - z + 0.9), (a - 0.38, G(13.0), (z + z1) / 2))
    window(south, mid - (-86.2), 6.4, 3.2, 1.6, 0.1)
    window(south, mid - xm, 5.0, 3.4, 4.0)
    for i in range(5):
        window(south, -9.4 + i * 4.7, 0.6, 3.4, 2.9)
        if i % 2 == 0:
            awning(south, -9.4 + i * 4.7, 3.7, 4.4, 1.8)
    for i in range(4):
        window(north, -8.4 + i * 5.6, 0.7, 3.6, 2.6)
    for i in range(9):
        t = -18.0 + i * 4.5
        for F in (west, east):
            window(F, t, 1.0, 3.0, 2.3)
            if i % 2:
                awning(F, t, 3.3, 4.3)
    for i in range(5):
        brolly(-88 + i * 4.6, z1 + 3.4 + (i % 2) * 1.5, 1.4)

    # The old machine shop's bones: posts and girders down both sides, a bowed truss over each pair, a painted board on the end one.
    xa, xb = -62.3, -48.2
    bays = [2.2 + i * 8.0 for i in range(7)]
    eave = G(9.8)
    for x in (xa, xb):
        for z in bays:
            bar(k, girder, (x, -0.2, z), (x, eave + 0.3, z), 0.42)
            k.box(conc, (0.9, 0.5, 0.9), (x, 0, z))
        bar(k, girder, (x, eave - 1.3, bays[0]), (x, eave - 1.3, bays[-1]), 0.34, 0.6)
    for z in bays:
        n, c, w = 12, (xa + xb) / 2, (xb - xa) / 2
        bow = [(c + w * (2 * i / n - 1), eave + 0.2 + 2.7 * (1 - (2 * i / n - 1) ** 2)) for i in range(n + 1)]
        bar(k, silver, (xa, eave + 0.1, z), (xb, eave + 0.1, z), 0.22)
        for i, (p, q) in enumerate(zip(bow, bow[1:])):
            bar(k, silver, (*p, z), (*q, z), 0.24)
            if 0 < i < n - 1:
                low = (p[0] + q[0]) / 2
                bar(k, silver, (*p, z), (low, eave + 0.1, z), 0.11)
                bar(k, silver, (low, eave + 0.1, z), (*q, z), 0.11)
    for x in (-59.0, -55.2, -51.4):                                                          # tied together along the top
        y = eave + 0.2 + 2.7 * (1 - ((x - (xa + xb) / 2) / ((xb - xa) / 2)) ** 2)
        bar(k, silver, (x, y, bays[0]), (x, y, bays[-1]), 0.14)
    z = bays[-1] + 0.2
    n = 10
    for i in range(n):                                                                       # the board: straight on top, bellied below
        a, b = xa + (xb - xa) * i / n, xa + (xb - xa) * (i + 1) / n
        low = lambda x: eave - 0.75 - 0.75 * (1 - ((x - (xa + xb) / 2) / ((xb - xa) / 2)) ** 2)  # noqa: E731
        for f in (1, -1):
            d = z + f * 0.09
            for mt, h0, h1 in ((white, lambda x: low(x) + 0.16, lambda x: eave + 0.05), (blue, low, lambda x: low(x) + 0.16)):
                q = [(a, h0(a), d), (b, h0(b), d), (b, h1(b), d), (a, h1(a), d)]
                k.poly(mt, *(q if f > 0 else q[::-1]))
    for i, z in enumerate(bays[:-1]):                                                        # lamps hung in it
        k.pipe(dark, [((xa + xb) / 2, eave, z + 4), ((xa + xb) / 2, eave - 1.6, z + 4)], 0.03, 3)
        k.turned(silver, [(0.42, eave - 2.3), (0.42, eave - 1.8), (0.1, eave - 1.5)], 8, ((xa + xb) / 2, 0, z + 4))
        bar(k, silver, (xa, eave + 0.1, z), ((xa + xb) / 2, eave + 0.1, z + 4), 0.05)
        bar(k, silver, ((xa + xb) / 2, eave + 0.1, z + 4), (xb, eave + 0.1, z), 0.05)

    crane(k, m, (-66.0, 83.5), math.atan2(-0.93, -0.36))

    # The restaurant on the point: a roof that falls one way, a glazed ground floor, a deck over the water side with rusty posts and red awnings.
    x0, x1, z0, z1 = -83.0, -72.2, 100.0, 124.6
    hw, he, up = G(15.4), G(12.4), 4.3
    west, south, east, north = edge((x0, z1), (x0, z0)), edge((x1, z1), (x0, z1)), edge((x1, z0), (x1, z1)), edge((x0, z0), (x1, z0))
    wall(pale, west, up, hw)
    wall(pale, east, up, he)
    for F, f in ((south, 1), (north, -1)):
        z = z1 if f > 0 else z0
        q = [(x0, up, z), (x1, up, z), (x1, he, z), (x0, hw, z)]
        pale.poly(*(q if f > 0 else q[::-1]))
    for F in (west, south, east, north):
        pane.poly(F(F.long / 2, 0.3, -0.25), F(-F.long / 2, 0.3, -0.25), F(-F.long / 2, up, -0.25), F(F.long / 2, up, -0.25))
        k.box(conc, (F.long, 0.9, 0.3), (0, -0.5, -0.1), F)
        n = round(F.long / 3)
        for i in range(n + 1):
            k.box(sash, (0.22, up, 0.3), (-F.long / 2 + F.long * i / n, 0, -0.12), F)
        k.box(sash, (F.long + 0.1, 0.45, 0.3), (0, up - 0.3, 0.02), F)
    o = 0.7
    fall = (hw - he) / (x1 - x0)
    roof = m("roofing", 0x9fa1a0, 0.8)
    k.poly(roof, (x0 - o, hw + o * fall, z0 - o), (x0 - o, hw + o * fall, z1 + o), (x1 + o, he - o * fall, z1 + o), (x1 + o, he - o * fall, z0 - o))
    k.poly(trim, (x1 + o, he - o * fall - 0.2, z0 - o), (x1 + o, he - o * fall - 0.2, z1 + o), (x0 - o, hw + o * fall - 0.2, z1 + o), (x0 - o, hw + o * fall - 0.2, z0 - o))
    k.box(trim, (0.16, 0.42, z1 - z0 + 2 * o), (x0 - o, hw + o * fall - 0.32, (z0 + z1) / 2))
    k.box(trim, (0.16, 0.42, z1 - z0 + 2 * o), (x1 + o, he - o * fall - 0.32, (z0 + z1) / 2))
    for z in (z0 - o, z1 + o):
        bar(k, trim, (x0 - o, hw + o * fall - 0.12, z), (x1 + o, he - o * fall - 0.12, z), 0.16, 0.42)
    window(west, -2.0, 9.6, 17.0, 0.7)
    window(west, -9.2, 5.0, 4.2, 3.2)
    for i in range(4):
        window(west, -4.6 + i * 4.3, 5.0, 3.6, 2.4)
    window(south, 1.6, 5.2, 5.6, 3.0)
    for i in range(4):
        window(east, -9 + i * 6, 5.4, 4.0, 2.0)
    k.box(cloth, (17.4, 0.16, 1.7), (1.8, 8.5, 0.85), west)
    k.box(cloth, (6.4, 0.16, 1.5), (1.2, 8.5, 0.75), south)
    # Its deck: over the ground floor's terrace on the west, round the south end.
    a, b = x0 - 7.4, z1 + 4.6
    k.box(deck, (x0 - a, 0.3, b - z0 - 2), ((a + x0) / 2, up - 0.3, (z0 + 2 + b) / 2))
    k.box(deck, (x1 - x0, 0.3, b - z1), ((x0 + x1) / 2, up - 0.3, (z1 + b) / 2))
    k.box(sash, (0.24, 0.5, b - z0 - 2), (a, up - 0.4, (z0 + 2 + b) / 2))
    k.box(sash, (x1 - a, 0.5, 0.24), ((a + x1) / 2, up - 0.4, b))
    rail = m("rail", 0x8d999c, 0.25)
    for p, q in (((a, z0 + 2), (a, b)), ((a, b), (x1, b)), ((x1, b), (x1, z1)), ((x0, z0 + 2), (a, z0 + 2))):
        F = edge(q, p)
        n = max(1, round(F.long / 2.2))
        for i in range(n):
            s = -F.long / 2 + F.long * (i + 0.5) / n
            k.box(rail, (F.long / n - 0.14, 0.85, 0.05), (s, up + 0.12, 0), F)
        bar(k, dark, F(-F.long / 2, up + 1.08), F(F.long / 2, up + 1.08), 0.09)
    for z in (z0 + 3, z0 + 11, z0 + 19, b - 1):                                              # rusty posts, leaning out a little
        bar(k, rust, (a - 0.2, -1.5, z), (a - 0.55, up + 5.0, z), 0.42)
    bar(k, rust, (x0 - 1.2, -1.5, b + 0.2), (x0 - 0.9, up + 5.0, b + 0.3), 0.42)
    bar(k, rust, (x1 - 1.0, -1.5, b + 0.2), (x1 - 0.8, up + 5.0, b + 0.3), 0.42)
    for i in range(7):
        brolly(x0 - 2.2 - (i % 2) * 2.6, z0 + 4.5 + i * 3.5, 1.35, up)
    for i in range(3):
        brolly(x0 + 1.6 + i * 3.4, z1 + 2.4, 1.3, up)
    for z in np.arange(z0 + 3, b, 4.2):
        bar(k, sash, (a + 0.3, -1.5, z), (a + 0.3, up - 0.3, z), 0.2)

    o = join([s.solid(t) for s, t in ((cream, "cream"), (red, "red"), (pale, "siding"), (pane, "pane"))] + [k.node("kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 8.0, 0.52, 10, True)
    return o


def hotel(name):
    """White floors stepped back up a tower at the west end, a long wing of balconies running east from it, a glazed podium in the crook between."""
    k, roll = Kit(), random.Random(5)
    m = lambda n, *a: mat("lh_" + n, *a)  # noqa: E731
    rail, cap, dark = m("rail", 0xc3d0d1, 0.25), m("cap", 0xf4f5f3, 0.6), m("dark", 0x4b5254, 0.8)
    white, roof, rooms, tall, green = Even(plain("lh_paint", 0xf6f6f2, 0.7), 4.0), Even(plain("lh_roof", 0xb4b5b0, 0.95), 4.0), None, None, None
    rooms = Skin(curtain("lh_rooms", 0xb7c8cf, 0x5d7079, 0xf6f6f2, 4, 6, 0xf6f6f2, 0.20, 0.07, 0.34, 0xd6d6cf, 0.05, 0.12), 1.0)
    tall = Skin(curtain("lh_tall", 0xaec4c4, 0x5b7376, 0xe9ecea, 2, 6, 0xf6f6f2, 0.24, 0.04, 0.10, 0xc9cac4, 0.05, 0.10, seed=4), 1.0)
    FLOOR = 3.05

    def glass(skin, F, s0, s1, y0, y1, bay=2.1, storey=FLOOR, rows=4, d=0.0):
        """The picture laid on a wall, its floors in step with the storeys."""
        u0, u1 = s0 / bay / 6, s1 / bay / 6
        v0, v1 = 0.0, (y1 - y0) / storey / rows
        i = len(skin.pts)
        skin.pts += [F(s1, y0, d), F(s0, y0, d), F(s0, y1, d), F(s1, y1, d)]
        skin.at += [(u1, v0), (u0, v0), (u0, v1), (u1, v1)]
        skin.faces.append((i, i + 1, i + 2, i + 3))

    def balcony(F, s0, s1, y, reach, sides=(True, True), d0=0.0):
        """One floor's balcony: a white slab with a deep edge, panes of glass and a white rail."""
        block(white, F, s0, s1, y - 0.42, y + 0.04, d0, reach)
        n = max(1, round((s1 - s0) / 2.4))
        for i in range(n):
            a, b = s0 + (s1 - s0) * i / n + 0.08, s0 + (s1 - s0) * (i + 1) / n - 0.08
            for f in (1, -1):
                e = reach - 0.1 if f > 0 else reach - 0.15                                   # (its two faces a little apart, or they bake black)
                q = [F(b, y + 0.12, e), F(a, y + 0.12, e), F(a, y + 0.92, e), F(b, y + 0.92, e)]
                k.poly(rail, *(q if f > 0 else q[::-1]))
        bar(k, cap, F(s0, y + 0.98, reach - 0.1), F(s1, y + 0.98, reach - 0.1), 0.1)
        for s, on in ((s0 + 0.08, sides[0]), (s1 - 0.08, sides[1])):
            if on:
                for f in (1, -1):
                    t = s - 0.025 * f
                    q = [F(t, y + 0.12, d0), F(t, y + 0.12, reach - 0.12), F(t, y + 0.92, reach - 0.12), F(t, y + 0.92, d0)]
                    k.poly(rail, *(q[::-1] if f > 0 else q))
                bar(k, cap, F(s, y + 0.98, d0), F(s, y + 0.98, reach - 0.1), 0.1)

    def eaves(ring, y, reach=1.2):
        """The thin white roof that sails out past the walls, turned up at its edge."""
        big = out(ring, reach)
        slab(white, big, y, y + 0.32, True, False)
        lid(roof, big, y + 0.33)
        for a, b in zip(big, big[1:] + big[:1]):
            F = edge(a, b)
            block(white, F, -F.long / 2, F.long / 2, y - 0.18, y + 0.5, -0.02, 0.12)

    def mass(skin, ring, y0, y1, bay=2.1, storey=FLOOR, rows=4):
        for a, b in zip(ring, ring[1:] + ring[:1]):
            F = edge(a, b)
            glass(skin, F, -F.long / 2, F.long / 2, y0, y1, bay, storey, rows)

    first = G(11.6)                                                                          # the rooms begin over a tall white foot
    # The foot: glass between white bands, right round.
    foot = [(-104.5, -44.5), (-14.6, -44.5), (-14.6, -22.0), (-82.0, -22.0), (-84.5, -7.0), (-104.5, -6.2)]
    mass(tall, foot, -0.6, first, 2.4, 4.1, 2)
    for a, b in zip(foot, foot[1:] + foot[:1]):
        F = edge(a, b)
        block(white, F, -F.long / 2 - 0.1, F.long / 2 + 0.1, first - 1.7, first + 0.1, -0.05, 0.22)
        block(white, F, -F.long / 2, F.long / 2, 3.4, 4.3, 0, 0.12)
    # The podium in the crook: a bow of glass under white bands, a roof garden on it.
    pod = [(-82.4, -22.4), (-51.0, -22.4), (-51.0, -20.6), (-60.0, -16.6), (-70.0, -14.6), (-83.2, -14.4)]
    ph = G(16.2)
    mass(tall, pod, -0.6, ph - 1.0, 2.4, 5.7, 2)
    for a, b in zip(pod[2:], pod[3:]):
        F = edge(b, a) if False else edge(a, b)
        block(white, F, -F.long / 2 - 0.15, F.long / 2 + 0.15, ph - 1.3, ph + 0.7, -0.4, 0.2)
        block(white, F, -F.long / 2 - 0.1, F.long / 2 + 0.1, 4.6, 6.6, -0.3, 0.14)
    lid(roof, pod, ph)

    # The wing: rooms set in a white grid, its roof stepping down to the east.
    n0, n1 = -44.0, -22.6
    steps = [(-83.0, -66.5, 42.6), (-66.5, -50.8, 41.2), (-50.8, -24.4, 34.9), (-24.4, -15.4, 32.2)]
    for i, (x0, x1, h) in enumerate(steps):
        top = G(h)
        floors = round((top - first) / FLOOR)
        ring = [(x0, n0), (x1, n0), (x1, n1), (x0, n1)]
        for (a, b), end in zip(zip(ring, ring[1:] + ring[:1]), (False, True, False, True)):
            F = edge(a, b)
            y0 = first if not end or b != ring[2] else (G(steps[i + 1][2]) if i + 1 < len(steps) else first)
            if end and a == ring[3]:
                y0 = top - 0.1                                                               # (against the higher part)
            if y0 < top - 0.2:
                glass(rooms, F, -F.long / 2, F.long / 2, first + math.floor((y0 - first) / FLOOR + 0.01) * FLOOR, top, 2.05)
        eaves(ring, top, 1.3 if i != 2 else 1.1)
        for z, f in ((n1, 1), (n0, -1)):                                                     # the grid: piers, bands, and in every other bay a balcony let in
            F = edge((x1, z), (x0, z)) if f > 0 else edge((x0, z), (x1, z))
            L = F.long
            if i in (0, 1) and f > 0:
                bays = 3
            else:
                bays = max(1, round(L / 4.4))
            for j in range(0 if i == (3 if f > 0 else 0) else 1, bays + 1):    # (one pier where two parts meet, not two)
                block(white, F, -L / 2 + L * j / bays - 0.2, -L / 2 + L * j / bays + 0.2, first, top, 0, 0.5, False)
            for q in range(floors):
                y = first + q * (top - first) / floors
                block(white, F, -L / 2, L / 2, y - 0.3, y + 0.18, 0, 0.42)
                for j in range(bays):
                    s0 = -L / 2 + L * j / bays + 0.2
                    s1 = s0 + L / bays - 0.4
                    if i in (0, 1) and f > 0:
                        balcony(F, s0, s1, y + 0.18, 1.0, (False, False), 0.4)
                    else:
                        w = (s1 - s0) * 0.58
                        a = s0 if (j + q * 0) % 2 else s1 - w
                        for h2 in (0.55, 1.0):
                            bar(k, cap, F(a, y + 0.18 + h2, 0.44), F(a + w, y + 0.18 + h2, 0.44), 0.07)
                        q4 = [F(a + w, y + 0.2, 0.42), F(a, y + 0.2, 0.42), F(a, y + 1.12, 0.42), F(a + w, y + 1.12, 0.42)]
                        k.poly(rail, *q4)
    # The set-back floors on the wing's roof have a terrace before them.
    F = edge((-51.0, n1), (-66.2, n1))
    balcony(F, -7.6, 7.6, G(35.2), 2.0, (True, True), 0.4)
    balcony(F, -5.0, 5.4, G(38.2), 1.7, (True, True), 0.4)

    # The tower at the west end: floors like trays, each reaching out a different way, drawn in as they climb.
    tower = [(-104.0, -44.0), (-82.6, -44.0), (-82.6, -24.0), (-85.6, -8.6), (-104.0, -8.0)]
    top = G(43.2)
    floors = round((top - first) / FLOOR)
    tall_ = (top - first) / floors
    for q in range(floors):
        y = first + q * tall_
        back = 0.0 if q < 4 else (q - 3) * 0.75                                              # the south end steps back
        ring = tower[:3] + [(-85.6, -8.6 - back), (-104.0, -8.0 - back)]
        for a, b in zip(ring, ring[1:] + ring[:1]):
            F = edge(a, b)
            glass(rooms, F, -F.long / 2, F.long / 2, y, y + tall_, 1.7, tall_, 4)
        lid(white, ring, y + tall_ - 0.01)
        for a, b in zip(ring, ring[1:] + ring[:1]):
            F = edge(a, b)
            block(white, F, -F.long / 2 - 0.05, F.long / 2 + 0.05, y - 0.42, y + 0.12, -0.05, 0.16)
        south, west, east = edge(ring[3], ring[4]), edge(ring[4], ring[0]), edge(ring[2], ring[3])
        h = south.long / 2
        reach = 2.7 - 0.25 * (q % 2)
        balcony(south, -h - 0.9, -0.9, y, reach + 0.3)
        balcony(south, 0.9, h + (1.6 if q % 3 else 0.4), y, reach - 0.4)
        if q > 2:
            block(white, south, -0.9, 0.9, y - 0.42, y + 0.04, 0, 1.2)
        h = west.long / 2
        balcony(west, -h - 1.0, -h + 4.6, y, 1.5)
        balcony(west, -1.6, 2.8, y, 1.1)
        balcony(west, h - 7.5, h - 3.2, y, 1.1)
        h = east.long / 2
        balcony(east, h - 6.8, h - 0.2, y, 1.6)
        balcony(east, -h + 2.2, -h + 6.0, y, 1.0)
    last = tower[:3] + [(-85.6, -8.6 - (floors - 4) * 0.75), (-104.0, -8.0 - (floors - 4) * 0.75)]
    eaves(last, top, 1.5)
    small = [(-100.0, -34.0), (-85.6, -34.0), (-85.6, -18.5), (-100.0, -18.5)]
    for a, b in zip(small, small[1:] + small[:1]):                                           # the garden on top, its little white house
        F = edge(a, b)
        glass(rooms, F, -F.long / 2, F.long / 2, top + 0.4, top + 3.0, 2.1, 2.6, 4)
    slab(white, out(small, 0.5), top + 2.9, top + 3.3)
    ring = out(last, 1.1)
    for a, b in zip(ring, ring[1:] + ring[:1]):
        guard(k, cap, [(a[0], top + 0.3, a[1]), (b[0], top + 0.3, b[1])], 2.0)
    leaf = m("leaf", 0x4d6b3a, 0.95)
    for i in range(16):
        x, z = roll.uniform(-102, -84), roll.choice((-41.5, -39.0, -16.6, -15.4))
        k.box(cap, (1.0, 0.6, 1.0), (x, top + 0.33, z))
        k.ball(leaf, roll.uniform(0.6, 0.95), (x, top + 1.5, z), (1, roll.uniform(0.9, 1.7), 1), 7, 5)
    # The white fin at the north-west corner, tapering to a point.
    x, z = -104.9, -44.6
    for f in (1, -1):
        q = [(x - 0.35 * f, first, z - 1.6 * f), (x - 0.35 * f, first, z + 1.6 * f), (x - 0.35 * f, top + 2.0, z + 1.4 * f), (x - 0.35 * f, top + 5.6, z - 0.9 * f)]
        white.poly(*(q if f > 0 else [(x + 0.35, first, z + 1.6), (x + 0.35, first, z - 1.6), (x + 0.35, top + 5.6, z - 1.3), (x + 0.35, top + 2.0, z + 1.4)]))
    k.box(cap, (0.7, top + 2.0 - first, 0.12), (x, first, z + 1.55))
    k.box(cap, (0.7, top + 4.8 - first, 0.12), (x, first, z - 1.5))
    o = join([s.solid(t) for s, t in ((white, "white"), (roof, "roof"), (rooms, "rooms"), (tall, "tall"))] + [k.node("kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 7.0, 0.6, 8, True)
    return o


if __name__ == "__main__":
    out_, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out_, name + ".glb"), [(hotel if name == "lonsdale-hotel" else yards)(name)])
    if len(sys.argv) > 3:
        if name == "lonsdale-hotel":
            look(sys.argv[3], (-60, 22, -26), 95, ((330, 22), (160, 8)), 800)
            look(sys.argv[3] + "n", (-90, 26, -14), 48, ((155, 4),), 1100)
        else:
            look(sys.argv[3], (-80, 10, 60), 120, ((340, 25), (60, 16)), 800)
            look(sys.argv[3] + "s", (-68, 16, 80), 48, ((25, 2),), 1100)
            look(sys.argv[3] + "n", (-80, 8, 112), 40, ((235, 10),), 1100)

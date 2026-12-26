"""Vancouver House for City Drive: the tower by the Granville Bridge that stands on a triangle and is a full rectangle by its thirty-sixth floor, one
corner reaching out over the bridge's ramps a little further on every floor. Boxes of balcony on the south-west, banded glass to the south-east,
a scatter of light and dark panels on the two sides facing downtown, and long finned balconies up the hollow one.
  python vanhouse.py OUT vancouver-house [preview]    ( x 18.3 degrees from north; Howe Street z minus, the bridge z plus )
Its plan is off OpenStreetMap, its heights off the public lidar ( y 0 is 12 m over the sea ); its look is from photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import mathutils.geometry  # noqa: E402
import numpy as np  # noqa: E402
from brickwork import bar, edge, sheet  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, reset  # noqa: E402
from mason import shade  # noqa: E402
from mathutils import Vector  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402

A, B, C, D = (-14.6, -22.0), (24.0, -3.6), (11.9, 21.8), (-26.7, 3.4)
FOOT, LOW, TOP, N = -2.0, 5.2, 152.2, 48
TALL = (TOP - LOW) / N
# How far along its south-east side the tower reaches, by height ( off a photo from Granville Island ).
REACH = ((0, 0.27), (0.1, 0.33), (0.21, 0.41), (0.32, 0.49), (0.43, 0.62), (0.54, 0.75), (0.63, 0.86), (0.70, 0.94), (0.76, 1.0), (1, 1.0))
# Where the piers stand on the south-west side, from its left end; a floor of the first, then the second, the first, the third.
PIERS = ((4.5, 12.8, 20.1), (1.4, 9.2, 17.5, 24.7), (4.5, 12.8, 20.1), (0.7, 7.6, 15.9, 23.2))
STAND = (0.0, 1.1, 0.0, 1.9)


def metal(name, tone, across, up, holes=False):
    """Aluminium sheets, their joints, and rows of small holes on the dark ones. 4 m of it."""
    rnd = np.random.default_rng(len(name))
    M = 256
    y, x = np.mgrid[0:M, 0:M]
    t = 1 + 0.03 * noise((M, M), 60, 50, rnd) + 0.015 * noise((M, M), 2, 2, rnd)
    t[(x % (M // across) < 2) | (y % (M // up) < 2)] *= 0.72
    if holes:
        t[(x % 6 < 3) & (y % 6 < 3)] *= 0.86
    return picture(name, np.clip(rgb(tone) * t[..., None], 0, 1), 0.45)


def panes():
    """Four broad windows, one over another: seven sheets of glass each, blinds and lamps behind some."""
    H, W = 256, 1024
    rnd = np.random.default_rng(12)
    c = np.zeros((4 * H, W, 3))
    for i in range(4):
        a = c[i * H:(i + 1) * H]
        y, x = np.mgrid[0:H, 0:W]
        n = np.minimum(x * 7 // W, 6)
        g = rgb(0x6d8596) + (rgb(0x232b33) - rgb(0x6d8596)) * np.clip(y / 190, 0, 1)[..., None] ** 0.7
        g = g * (rnd.uniform(0.8, 1.15, 7)[n] * (1 + 0.14 * noise((H, W), 60, 90, rnd)))[..., None]
        for j in range(7):
            q = rnd.random()
            if q < 0.25:
                g[(n == j) & (y < 256 * rnd.uniform(0.4, 1))] = rgb(0xa9a69c) * rnd.uniform(0.7, 0.95)
            elif q < 0.36:
                g[(n == j) & (y > 60)] = rgb(0x8b7050) * 0.8
        g[(x * 7 % W < 46) | (y < 8) | (y > 246)] = rgb(0x2a2d30)
        g[y < 26] *= 0.45
        a[:] = g
    return picture("vh_panes", np.clip(c, 0, 1), 0.16)


def roofing():
    rnd = np.random.default_rng(3)
    return picture("vh_roof", np.clip(rgb(0x94928c) * (1 + 0.08 * noise((128, 128), 9, 9, rnd))[..., None], 0, 1), 0.95)


def between(p, q, f):
    return (p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f)


def build(name):
    rnd = np.random.default_rng(5)
    frame, light, dark = Skin(metal("vh_frame", 0xcbc6c1, 2, 1), 4.0), Skin(metal("vh_light", 0xc9cccd, 4, 1), 4.4), Skin(metal("vh_shade", 0x858a90, 2, 2, True), 2.2)
    glass, under, top = Skin(panes(), 1.0), Skin(metal("vh_under", 0x5d4f47, 2, 2), 4.0), Skin(roofing(), 8.0)
    rail = Skin(picture("vh_rail", np.ones((8, 8, 3)) * rgb(0x8ba0a6), 0.12), 1.0)

    def flat(skin, F, s0, s1, y0, y1, d=0.0):
        if s1 - s0 > 0.02 and y1 - y0 > 0.02:
            skin.poly(F(s1, y0, d), F(s0, y0, d), F(s0, y1, d), F(s1, y1, d))

    def window(F, s0, s1, y0, y1, d):
        """As many of the seven sheets as fit, each a bit over a metre."""
        i, n = int(rnd.integers(4)), min(1.0, max(1, round((s1 - s0) / 1.2)) / 7)
        u = int(rnd.integers(0, 8 - round(n * 7))) / 7
        sheet(glass, F, s0, s1, y0, y1, d, u + 0.002, u + n - 0.002, i / 4 + 0.004, (i + 1) / 4 - 0.004)

    def level(F, s0, s1, y0, y1, piers, wide, d, deep, balcony, open_=False):
        """A floor of frames: a band under and over, piers between, and in each opening its reveals, its glass and its rail."""
        lo, hi = y0 + 0.4, y1 - 0.35
        flat(frame, F, s0, s1, y0, lo, d)
        flat(frame, F, s0, s1, hi, y1, d)
        at, holes = s0, []
        for p in piers:
            l, r = max(s0, p - wide / 2), min(s1, p + wide / 2)
            if r - l > 0.05:
                flat(frame, F, l, r, lo, hi, d)
                if l - at > 0.3:
                    holes.append((at, l))
                at = r
        if s1 - at > 0.3:
            holes.append((at, s1))
        for l, r in holes:
            g = d - deep
            under.poly(F(l, hi, d), F(l, hi, g), F(r, hi, g), F(r, hi, d))
            frame.poly(F(l, lo, d), F(r, lo, d), F(r, lo, g), F(l, lo, g))
            frame.poly(F(l, lo, d), F(l, lo, g), F(l, hi, g), F(l, hi, d))
            frame.poly(F(r, lo, g), F(r, lo, d), F(r, hi, d), F(r, hi, g))
            if not open_:
                window(F, l, r, lo, hi, g)
            if balcony:
                flat(rail, F, l, r, lo, lo + 0.85, d - 0.12)
        for s in (s0, s1):
            pts = [F(s, y0, d), F(s, y0, d - 2.4), F(s, y1, d - 2.4), F(s, y1, d)]
            frame.poly(*(pts if s == s0 else pts[::-1]))
        if d > 0.2:
            under.poly(F(s0, y0, d), F(s1, y0, d), F(s1, y0, 0), F(s0, y0, 0))
            frame.poly(F(s0, y1, 0), F(s1, y1, 0), F(s1, y1, d), F(s0, y1, d))

    # Where the dark panels gather, and where the light ones are let go for glass.
    size = (N + 4, 80)
    gather, thin = noise(size, 5, 5, np.random.default_rng(21)), noise(size, 4, 3, np.random.default_rng(22))

    def scatter(F, s0, s1, f, y0, y1, column, skip=0.0):
        """A floor of glass with panels hung over it, each a storey tall and none quite level with the next."""
        span = s1 - s0
        for i in range(max(1, round(span / 8))):
            n = max(1, round(span / 8))
            window(F, s0 + span * i / n, s0 + span * (i + 1) / n, y0, y1, 0)
        s, j = s0, 0
        while s < s1 - 0.4:
            c = min(79, column + int((s - s0) / 1.1))
            w = min(1.1 if rnd.random() < 0.55 else 2.2, s1 - s)
            shady = gather[f, c] > 0.45 or c in (column, column + 1) and (f // 9) % 2
            keep = 0.72 if shady else 0.66 - 0.5 * (thin[f, c] > 0.6)
            if rnd.random() < keep:
                up = rnd.choice((-0.55, 0.0, 0.0, 0.55))
                skin, out = (dark if shady else light), 0.14 + 0.1 * rnd.random()
                bar(skin, F, s + 0.03, s + w - 0.03, y0 + up + 0.04, y1 + up - 0.04, 0.0, out)
            s += w
            j += 1

    def finned(F, s0, s1, f, y0, y1):
        """A floor of the hollow side: a long balcony, its bright lip cut away below, the rooms' glass set back in its shade."""
        window(F, s0, (s0 + s1) / 2, y0 + 0.3, y1, -1.3)
        window(F, (s0 + s1) / 2, s1, y0 + 0.3, y1, -1.3)
        frame.poly(F(s1, y0 - 0.05, 1.15), F(s0, y0 - 0.05, 1.15), F(s0, y0 + 0.5, 1.45), F(s1, y0 + 0.5, 1.45))
        under.poly(F(s0, y0 - 0.05, 1.15), F(s1, y0 - 0.05, 1.15), F(s1, y0 - 0.3, -1.3), F(s0, y0 - 0.3, -1.3))
        frame.poly(F(s0, y0 + 0.5, 1.45), F(s0, y0 + 0.5, -1.3), F(s1, y0 + 0.5, -1.3), F(s1, y0 + 0.5, 1.45))
        flat(rail, F, s0, s1, y0 + 0.5, y0 + 1.45, 1.35)
        n = max(1, round((s1 - s0) / 5.2))
        for i in range(n + 1):
            s = min(max(s0 + (s1 - s0) * i / n, s0 + 0.25), s1 - 0.25)
            bar(dark, F, s - 0.22, s + 0.22, y0 + 0.4, y1 - 0.2, -1.3, 0.35, False)

    ends = []
    for f in range(N):
        y0, y1 = LOW + TALL * f, LOW + TALL * (f + 1)
        # ( It steps out two floors at a time. )
        t = (f // 2 * 2 + 1) / N
        reach = float(np.interp(t, *zip(*REACH)))
        P = between(D, C, reach)
        ends.append(P)
        last = f == N - 1

        # South-west, the boxes. ( Seen from outside its left end is A. )
        F = edge(D, A)
        h, row = F.long / 2, (N - 1 - f) % 4
        level(F, -h, h, y0, y1, sorted([h - p for p in PIERS[row]] + [-h + 0.3] + ([h - 0.2] if row % 2 == 0 else [])), 1.7, STAND[row], 0.6 if last else 2.1, True, last)

        low = y1 < 21.0  # ( Behind the podium. )
        # South-east, the bands: a pier every nine and a half metres, each floor's a third along from the last.
        F = edge(P, D)
        h = F.long / 2
        shift = (0.0, 3.4, 6.2, 3.0)[f % 4]
        piers = [h - 0.5 - shift - 9.5 * i for i in range(-1, 6)]
        if not low:
            level(F, -h, h, y0, y1, sorted([p for p in piers if p > -h + 2.4] + [-h + 0.8]), 1.9, 0.0, 0.6 if last else 0.75, f % 2 == 1, last)

        # North-west, all panels.
        F = edge(A, B)
        h = F.long / 2
        scatter(F, -h, h, f, y0, y1, 0)

        # North-east: long balconies below, panels above, the line between them climbing from one corner to the other.
        F = edge(B, P)
        h = F.long / 2
        cut = -h + 2 * h * min(1.0, max(0.0, (f - 26.0) / 9.5))
        if cut > -h + 1:
            scatter(F, -h, cut, f, y0, y1, 40)
        if cut < h - 1 and not low:
            finned(F, max(cut, -h), h, f, y0, y1)
            if cut > -h + 1:
                dark.poly(F(cut, y0, 0), F(cut, y0, -1.4), F(cut, y1, -1.4), F(cut, y1, 0))
        # What hangs over the floor below.
        if f == 0 or ends[-2] != P:
            y = y0 + 0.02
            under.poly(*[(x, y, z) for x, z in (A, B, P, D)])

    # Its roof, a storey down behind the open frames, and the plant on it.
    top.poly(*[(x, TOP - TALL + 0.55, z) for x, z in (D, C, B, A)])
    for q0, q1, y in (((0.16, 0.3), (0.84, 0.86), 1.2), ((0.3, 0.4), (0.62, 0.78), 5.2)):
        spot = lambda u, v: between(between(A, B, u), between(D, C, u), v)  # noqa: E731
        ring = [spot(q0[0], q0[1]), spot(q1[0], q0[1]), spot(q1[0], q1[1]), spot(q0[0], q1[1])]
        for a, b in zip(ring, ring[1:] + ring[:1]):
            F = edge(a, b)
            flat(dark, F, -F.long / 2, F.long / 2, TOP - TALL + 0.5, TOP + y)
        top.poly(*[(x, TOP + y, z) for x, z in reversed(ring)])
    for a, b in ((A, B), (B, C)):
        F = edge(a, b)
        flat(light, edge(b, a), -F.long / 2 + 0.1, F.long / 2 - 0.1, TOP - TALL, TOP, -0.3 + 0.6)
        bar(frame, F, -F.long / 2, F.long / 2, TOP, TOP + 0.25, -0.35, 0.1)
    for a, b in ((C, D), (D, A)):
        F = edge(a, b)
        bar(frame, F, -F.long / 2, F.long / 2, TOP, TOP + 0.2, -0.6, 0.05)

    # The hall at its foot: glass between white walls that lean with the first floors.
    P = ends[0]
    ring = [A, B, P, D]
    for i, (a, b) in enumerate(zip(ring, ring[1:] + ring[:1])):
        F = edge(a, b)
        h = F.long / 2
        n = max(1, round(F.long / 7))
        for j in range(n):
            window(F, -h + 2 * h * j / n, -h + 2 * h * (j + 1) / n, FOOT, LOW, -0.4)
        for j in range(n + 1):
            s = min(max(-h + 2 * h * j / n, -h + 0.45), h - 0.45)
            bar(light, F, s - 0.45, s + 0.45, FOOT, LOW, -0.4, 0.05, False)
        bar(light, F, -h, h, LOW - 0.9, LOW, -0.4, 0.12)

    # The two blocks that wrap its foot, along Howe Street and under the bridge: pale panels, broad windows, shops on the street.
    M = (-14.0, 25.65)
    for ring, y in (([B, (66.2, 17.4), (62.2, 25.6), M, P], 21.6), ([P, M, (-66.2, 25.7), (-54.4, 2.7), (-34.4, 12.6), (-32.6, 9.2), D], 24.6)):
        for a, b in list(zip(ring, ring[1:]))[:-1] if y < 22 else list(zip(ring, ring[1:]))[1:]:
            F = edge(a, b)
            h = F.long / 2
            tier = (y + 0.0 - 4.6) / 5
            n = max(1, round(F.long / 7.4))
            for j in range(n):
                s0, s1 = -h + 2 * h * j / n, -h + 2 * h * (j + 1) / n
                window(F, s0, s1, FOOT, 4.0, -0.35)
                for i in range(5):
                    e = 0.9 + 1.7 * ((i + j) % 2)
                    if s1 - s0 > 4.5:
                        window(F, s0 + e, s1 - 2.6 + e, 4.6 + tier * i + 0.75, 4.6 + tier * (i + 1) - 0.35, 0.04)
                bar(light, F, s0 - 0.0, s0 + 0.5, FOOT, 4.0, -0.35, 0.0, False)
            flat(light, F, -h, h, 4.0, y)
            under.poly(F(-h, 4.0, 0), F(h, 4.0, 0), F(h, 4.0, -0.35), F(-h, 4.0, -0.35))
            bar(light, F, -h, h, y - 0.02, y + 0.9, -0.3, 0.0, False)
            flat(light, edge(b, a), -h, h, y, y + 0.9, 0.3)
        # ( Its roof as slices from one corner, the plan being hollow. )
        for tri in mathutils.geometry.tessellate_polygon([[Vector((x, z, 0)) for x, z in ring]]):
            pts = [ring[i] for i in tri]
            turn = (pts[1][0] - pts[0][0]) * (pts[2][1] - pts[0][1]) - (pts[2][0] - pts[0][0]) * (pts[1][1] - pts[0][1])
            top.poly(*[(x, y, z) for x, z in (pts[::-1] if turn > 0 else pts)])
    skins = [skin.solid("vh" + str(i)) for i, skin in enumerate((frame, light, dark, glass, under, top, rail))]
    o = join(skins, name)
    shade(o, 7.0, 0.55, 12, False)
    return o


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (0, 74, 0), 190, ((225, 6), (45, 8)), 900)

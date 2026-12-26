"""Harbour Centre for City Drive: the brown-grey tower of deep-set windows, the lookout like a saucer set low over its lift shaft on the Hastings
Street side, the ringed mast, and round its foot the old Spencer's store in buff brick and cream clay.
  python harbour.py OUT harbour-centre [preview]    ( x 134.3 degrees from north, z to the south-west; y 0 is 13.7 m over the sea )
Plans and heights are from the public lidar; the look is from photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from angkor import Painted  # noqa: E402
from arena import letters  # noqa: E402
from brickwork import bar, edge, rect, sheet  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402

FOOT, ROOF, CX, CZ = -2.6, 109.8, -14.0, 14.8
CAST = 0x9b948a


def cast():
    """Precast panels, 5.75 m to the tile: a joint down each bay's edge, rain down the face."""
    rnd = np.random.default_rng(1)
    M = 512
    y, x = np.mgrid[0:M, 0:M]
    t = 1 + 0.03 * noise((M, M), 4, 4, rnd) + 0.05 * noise((M, M), 120, 14, rnd)
    t[x % 256 < 3] *= 0.7
    t[y % 170 < 2] *= 0.82
    return picture("hc_cast", np.clip(rgb(CAST) * t[..., None], 0, 1), 0.88)


def lights():
    """Eight office windows over a row of shop fronts."""
    rnd = np.random.default_rng(2)
    c = np.zeros((512, 1024, 3))
    y, x = np.mgrid[0:256, 0:128]
    for i in range(8):
        g = rgb(0x5d7180) + (rgb(0x20282f) - rgb(0x5d7180)) * np.clip(y / 256, 0, 1)[..., None] ** 0.7
        g = g * (rnd.uniform(0.75, 1.15) * (1 + 0.1 * noise((256, 128), 80, 50, rnd)))[..., None]
        if i in (1, 4, 5):
            g[y < rnd.integers(60, 170)] = rgb(0x9f9a8c) * rnd.uniform(0.7, 0.95)
        g[(x < 5) | (x > 122) | (y > 249) | (np.abs(x - 64) < 3)] = rgb(0x2b2a28)
        g[:14] *= 0.45
        c[:256, 128 * i:128 * (i + 1)] = g
    y, x = np.mgrid[0:256, 0:1024]
    g = rgb(0x73828a) + (rgb(0x2a2f33) - rgb(0x73828a)) * (y / 256)[..., None]
    g = g * (rnd.uniform(0.7, 1.3, 16)[x // 64] * (1 + 0.15 * noise((256, 1024), 60, 60, rnd)))[..., None]
    lamp = (y > 70) & (y < 200) & (rnd.random(16)[x // 64] > 0.5)
    g[lamp] = g[lamp] * 0.6 + rgb(0xd9b77c) * 0.4
    g[(x % 128 < 7) | (y < 8) | (np.abs(y - 58) < 4) | (y > 244)] = rgb(0x2c2a27)
    c[256:] = g
    return picture("hc_lights", np.clip(c, 0, 1), 0.2)


def store():
    """Two bays by two floors of Spencer's: buff brick, cream clay round three sashes, a panel under each. 12.4 m by 9.4 to the tile."""
    rnd = np.random.default_rng(3)
    W, H = 1024, 776
    y, x = np.mgrid[0:H, 0:W]
    course = y // 6
    t = 1 + 0.06 * noise((H, W), 5, 12, rnd) + 0.05 * noise((H, W), 90, 60, rnd)
    brick = rgb(0xc99f72) * (t * rnd.uniform(0.9, 1.08, (H // 6 + 1, W // 16 + 2))[course, (x + course % 2 * 8) // 16])[..., None]
    brick[y % 6 < 1] *= 0.88
    c = brick
    cream, mm = rgb(0xe3d3b0), 1024 / 12.4
    for j in range(2):
        for i in range(2):
            u = (x - i * 512 - 256) / mm
            v = ((j + 1) * 388 - y) / mm
            here = (np.abs(u) < 3.1) & (v >= 0) & (v < 4.7)
            c[here & (v < 0.42)] = cream
            c[here & (np.abs(u) < 2.35) & (v < 4.25)] = cream
            c[here & (np.abs(u) < 1.9) & (v > 0.55) & (v < 0.95)] = cream * 0.86
            for q in (-1.32, 0, 1.32):
                w = here & (np.abs(u - q) < 0.56) & (v > 1.1) & (v < 3.9)
                k = rnd.uniform(0.8, 1.2)
                c[w] = ((rgb(0x4e606b) * (0.55 + 0.2 * v)[..., None]) * k)[w]
                if rnd.random() < 0.45:
                    b = w & (v > rnd.uniform(2.5, 3.4))
                    c[b] = rgb(0xb7ab90) * 0.85
                c[w & ((np.abs(np.abs(u - q) - 0.52) < 0.05) | (np.abs(v - 2.5) < 0.05))] = rgb(0x4a3d30)
                c[w & (v > 3.75)] *= 0.5
    c = c * (1 - 0.1 * np.clip(noise((H, W), 200, 9, rnd), 0, 1))[..., None]
    return picture("hc_store", np.clip(c, 0, 1), 0.85)


def build(name):
    k = Painted()
    rnd = np.random.default_rng(4)
    wall, pane, old = Skin(cast(), 5.75), Skin(lights(), 1.0), Skin(store(), 1.0)
    gravel = Skin(picture("hc_gravel", np.clip(rgb(0x8d897f) * (1 + 0.1 * noise((128, 128), 6, 6, rnd))[..., None], 0, 1), 0.95), 8.0)
    pale, beige, under = mat("hc_ring", 0xdcdad3, 0.6), mat("hc_beige", 0xb4aba0, 0.75), mat("hc_cone", 0xa19990, 0.85)
    dark, blue, white, cream = mat("hc_dark", 0x23282c, 0.35, 0.2), mat("hc_blue", 0x1d3f78, 0.5), mat("hc_white", 0xf0f1f0, 0.5), mat("hc_cream", 0xe3d3b0, 0.8)
    steel, green = mat("hc_steel", 0x8d9396, 0.45, 0.4), mat("hc_awning", 0x37546b, 0.8)

    def flat(skin, F, s0, s1, y0, y1, d=0.0):
        k.poly(skin, F(s1, y0, d), F(s0, y0, d), F(s0, y1, d), F(s1, y1, d))

    def crown(ring, y, high, skin, wide=0.5, out=0.0):
        for a, b in zip(ring, ring[1:] + ring[:1]):
            F = edge(a, b)
            h = F.long / 2 + out
            flat(skin, F, -h, h, y, y + high, out)
            G = lambda s, y_, d: F(-s, y_, -d)  # noqa: E731
            flat(skin, G, -h, h, y - 0.05, y + high, wide)
            k.poly(skin, F(h, y + high, out), F(-h, y + high, out), F(-h, y + high, -wide), F(h, y + high, -wide))
        gravel.poly(*[(x, y, z) for x, z in reversed(ring)])

    # ---- The tower: every window at the bottom of a splayed box.
    ring = rect(-31.5, 3.0, -15.5, 11.0)
    LOW, ROWS, STEP = 29.3, 21, 3.72
    for i, (a, b) in enumerate(zip(ring, ring[1:] + ring[:1])):
        F = edge(a, b)
        h, n = F.long / 2, (12, 9)[i % 2]
        w = 2 * h / n
        base = LOW - 14.0 if i in (1, 2, 3) else LOW - 0.5
        flat(wall, F, -h, h, base, LOW)
        flat(wall, F, -h, h, LOW + ROWS * STEP, ROOF)
        for j in range(n):
            s = -h + w * (j + 0.5)
            if i == 2 and abs(s) < 4.6:
                continue
            for r in range(ROWS):
                y = LOW + r * STEP
                o = (s - 1.08, s + 1.08, y + 0.5, y + 3.1)
                g = (s - 0.86, s + 0.86, y + 0.92, y + 2.95)
                e = (s - w / 2, s + w / 2, y, y + STEP)
                for (p, dp), (q, dq) in (((e, 0), (o, 0)), ((o, 0), (g, -0.5))):
                    A = [F(p[1], p[2], dp), F(p[0], p[2], dp), F(p[0], p[3], dp), F(p[1], p[3], dp)]
                    B = [F(q[1], q[2], dq), F(q[0], q[2], dq), F(q[0], q[3], dq), F(q[1], q[3], dq)]
                    for m in range(4):
                        l = (m + 1) % 4
                        wall.poly(A[m], A[l], B[l], B[m])
                u = int(rnd.integers(0, 8)) / 8
                sheet(pane, F, g[0], g[1], g[2], g[3], -0.5, u + 0.001, u + 0.124, 0.502, 0.998)
        # The blue square at each face's left corner, its white waves.
        s = h - 1.35
        k.box(blue, (2.4, 3.3, 0.16), (s, ROOF - 1.7, 0.08), F)
        for q in range(3):
            y = ROOF - 0.9 + 0.75 * q
            k.pipe(white, [F(s + 0.75, y, 0.18), F(s + 0.3, y + 0.32, 0.18), F(s - 0.15, y + 0.05, 0.18), F(s - 0.75, y + 0.35, 0.18)], 0.1, 4)
        if i in (0, 1):
            letters(k, dark, "Harbour Centre", 1.45, lambda u_, v, d_, F=F, h=h: F(h - 11.2 - u_, ROOF - 0.95 + v, 0.08 + d_))
    crown(ring, ROOF, 1.8, wall)
    k.box(wall, (10, 2.6, 6), (-20, ROOF, -9))
    k.box(steel, (4, 1.6, 3), (-6, ROOF, -9))

    # ---- The lift shaft up the Hastings side, its glass channel, and the neck over the roof.
    F = edge((3.0, 16.6), (-31.5, 16.6))
    c = -(CX + 14.25)
    for s0, s1 in ((c - 4.9, c - 1.7), (c + 1.7, c + 4.9)):
        bar(wall, F, s0, s1, 14.0, ROOF + 1.8, -5.7, 0.0)
        for s in (s0 + 1.05, s1 - 1.05):
            k.box(dark, (0.07, ROOF - 10, 0.02), (s, 14, 0.0), F)
    sheet(pane, F, c - 1.7, c + 1.7, 14.0, ROOF + 1.8, -0.9, 0, 0.123, 0.6, 0.601)
    for y in range(18, 113, 4):
        k.box(steel, (3.4, 0.25, 0.3), (c, y, -0.85), F)
    k.box(steel, (0.3, ROOF - 12, 0.3), (c, 14, -0.8), F)
    k.box(white, (2.7, 3.0, 1.0), (c, 71, -0.6), F)
    k.box(dark, (2.3, 1.6, 0.06), (c, 71.8, -0.06), F)
    k.turned(dark, [(8.4, ROOF - 0.5), (8.4, 117.2)], 8, (CX, 0, CZ), turn=math.pi / 8, angle=15)
    for a in range(16):
        t = math.tau * a / 16
        x, z = CX + 8.5 * math.cos(t), CZ + 8.5 * math.sin(t)
        k.box(steel if a % 3 else white, (0.5, 2.4, 0.5), (x, ROOF + 2.4 + a % 2, z))
        k.box(steel, (0.25, 7.0, 0.25), (x, ROOF, z))
    # ---- The lookout. An eight-sided cone, then rings of clay-coloured panels between two leaning bands of dark glass.
    at, n = (CX, 0, CZ), 40
    turned = lambda m, p, n=n, **q: k.turned(m, p, n, at, **q)  # noqa: E731
    turned(under, [(8.2, 116.6), (9.4, 116.8), (14.6, 122.0)], 8, turn=math.pi / 8, angle=15)
    turned(under, [(9.0, 121.0), (14.2, 121.2), (15.8, 122.6), (16.4, 124.0)])
    turned(beige, [(16.4, 124.0), (16.8, 124.2), (17.2, 126.2), (16.8, 126.3)], angle=25)
    turned(dark, [(16.5, 126.3), (17.6, 129.4)])
    turned(beige, [(17.4, 129.3), (18.2, 129.5), (18.5, 131.6), (18.0, 131.7)], angle=25)
    turned(dark, [(17.8, 131.7), (18.8, 134.7)])
    turned(pale, [(18.6, 134.6), (19.35, 134.8), (19.5, 137.4), (18.9, 137.4), (18.7, 136.6)], angle=25)
    turned(gravel, [(18.7, 136.6), (9.0, 139.6)])
    turned(pale, [(9.0, 139.5), (9.0, 142.6), (8.4, 142.9)], angle=25)
    turned(gravel, [(8.4, 142.9), (0.05, 144.4)])
    for i in range(n):
        t = math.tau * (i + 0.0) / n
        P = lambda r, y: (CX + r * math.cos(t), y, CZ - r * math.sin(t))  # noqa: E731,B023
        k.pipe(steel, [P(16.55, 126.3), P(17.65, 129.4)], 0.07, 4, caps=False)
        k.pipe(steel, [P(17.85, 131.7), P(18.85, 134.7)], 0.07, 4, caps=False)
    # The mast: a white tube with four rings of panels, red at its head.
    k.pipe(white, [(CX, 144.0, CZ), (CX, 156.0, CZ), (CX, 167.0, CZ)], [0.75, 0.55, 0.3], 10)
    k.pipe(mat("hc_red", 0xc8322b, 0.6), [(CX, 167.0, CZ), (CX, 172.0, CZ)], [0.32, 0.12], 8)
    for y in (147.0, 151.6, 156.2, 160.8):
        for q in (0.0, 1.1):
            turned(white, [(1.75, y + q), (1.95, y + q), (1.95, y + q + 0.28), (1.75, y + q + 0.28), (1.75, y + q)], 16)
        for a in range(6):
            t = math.tau * a / 6
            k.box(white, (0.35, 1.3, 0.35), (CX + 1.75 * math.cos(t), y, CZ + 1.75 * math.sin(t)))
            k.pipe(steel, [(CX, y + 0.2, CZ), (CX + 1.75 * math.cos(t), y + 0.2, CZ + 1.75 * math.sin(t))], 0.07, 4)
    for x, z, r in ((-21.0, 10.0, 1.0), (-8.0, 9.0, 0.8), (-22.0, 19.0, 0.9)):
        k.pipe(steel, [(x, 138, z), (x, 140.6, z)], 0.1, 5)
        k.ball(white, r, (x, 140.8, z), (1, 1, 0.35), 10, 6)

    # ---- Its foot: a plain block of the same panels with bands of windows, down the hill to Cordova; the way in on Hastings.
    def block(ring, y0, y1, bands, faces=(0, 1, 2, 3), high=1.1):
        for i, (a, b) in enumerate(zip(ring, ring[1:] + ring[:1])):
            F = edge(a, b)
            h = F.long / 2
            flat(wall, F, -h, h, y0, y1)
            if i in faces:
                n = max(1, int((F.long - 1) // 2.9))
                w = (F.long - 1.2) / n
                for y in bands:
                    for j in range(n):
                        s = -h + 0.6 + w * (j + 0.5)
                        u = int(rnd.integers(0, 8)) / 8
                        sheet(pane, F, s - w * 0.42, s + w * 0.42, y, y + 1.75, 0.03, u, u + 0.124, 0.502, 0.998)
                    bar(wall, F, -h, h, y - 0.3, y - 0.02, 0, 0.3)
                    bar(wall, F, -h, h, y + 1.77, y + 2.1, 0, 0.45)
        crown(ring, y1, high, wall)

    def shops(F, y0, y1, metres=6.0, awn=True):
        h, n = F.long / 2, max(1, round(F.long / metres))
        w = F.long / n
        for j in range(n):
            s = -h + w * (j + 0.5)
            u = (j % 4) / 4
            sheet(pane, F, s - w / 2 + 0.5, s + w / 2 - 0.5, y0, y1, 0.05, u, u + 0.25, 0.002, 0.498)
            if awn and j % 3 != 2:
                a, b = s - w / 2 + 0.4, s + w / 2 - 0.4
                k.poly(green, F(b, y1 - 0.9, 1.7), F(a, y1 - 0.9, 1.7), F(a, y1 + 0.1, 0.1), F(b, y1 + 0.1, 0.1))
                k.poly(green, F(a, y1 - 0.9, 1.7), F(b, y1 - 0.9, 1.7), F(b, y1 + 0.1, 0.1), F(a, y1 + 0.1, 0.1))

    main = rect(-37.0, 7.6, -41.0, -15.5)
    block(main, FOOT, LOW, (9.4, 13.6, 17.8, 22.0, 26.0))
    shops(edge(main[0], main[1]), -0.9, 4.2)
    shops(edge(main[3], main[0]), 1.4, 5.2, 6.0, False)
    west = rect(-37.4, -31.5, -15.5, 22.0)
    block(west, FOOT, 25.4, (9.4, 13.6, 17.8, 21.6), (2, 3))
    shops(edge(west[3], west[0]), 2.6, 6.8, 6.0, False)
    k.box(wall, (4.6, 32.0, 37.5), (5.3, 0, 3.2))
    hall = rect(-33.0, 7.6, 11.0, 40.0)
    block(hall, FOOT, 16.2, (), ())
    F = edge(hall[2], hall[3])
    h = F.long / 2
    # ( Hastings Street: a tall glass front between piers, a canopy the length of it. )
    for j in range(8):
        s = -h + 5.075 * (j + 0.5)
        sheet(pane, F, s - 2.1, s + 2.1, 5.3, 9.6, 0.05, (j % 4) / 4, (j % 4 + 1) / 4, 0.002, 0.498)
        for y in (11.0, 13.2):
            sheet(pane, F, s - 2.1, s + 2.1, y, y + 1.9, 0.05, 0.0, 0.5, 0.502, 0.998)
        bar(wall, F, s - 2.54 - 0.42, s - 2.54 + 0.42, 4.0, 16.4, 0, 0.55, False)
    k.box(dark, (2 * h, 0.5, 3.0), (0, 9.9, 1.5), F)
    k.box(white, (2 * h, 0.16, 0.1), (0, 10.0, 3.02), F)
    G = edge(hall[3], hall[0])
    for y in (11.0, 13.2):
        sheet(pane, G, -12, 12, y, y + 1.9, 0.05, 0.0, 1.0, 0.502, 0.998)

    # ---- Spencer's: bays of three sashes, clay cornices, the upper floors set back, a pediment over each corner.
    def floors(ring, y0, floor, count, top=0.0, bay=6.2):
        """Walls whose painting starts at y0, a floor every `floor` metres."""
        y1 = y0 + floor * count
        for a, b in zip(ring, ring[1:] + ring[:1]):
            F = edge(a, b)
            h, n = F.long / 2, max(1, round(F.long / bay))
            sheet(old, F, -h, h, y0, y1, 0, 0, n / 2, 0, count / 2)
            for j in range(n + 1):
                s = -h + 2 * h * j / n
                k.box(cream, (0.55, y1 - y0, 0.3), (max(-h + 0.27, min(h - 0.27, s)), y0, 0.12), F)
            for y, tall, out in ((y1 - 0.1, 0.9, 0.55), (y1 + 0.8, 0.35, 0.95), (y0 - 0.05, 0.45, 0.35)):
                k.box(cream, (2 * h + 2 * out, tall, out), (0, y, out / 2), F)
            for j in range(int(F.long / 1.2)):
                k.box(cream, (0.4, 0.4, 0.35), (-h + 0.6 + 1.2 * j, y1 + 0.42, 0.7), F)
        return y1

    low = rect(7.7, 44.4, -40.4, 39.0)
    for i, (a, b) in enumerate(zip(low, low[1:] + low[:1])):
        F = edge(a, b)
        h = F.long / 2
        k.poly(cream, F(h, FOOT, 0), F(-h, FOOT, 0), F(-h, 7.9, 0), F(h, 7.9, 0))
        if i != 3:
            if i == 1:
                # ( Richards Street climbs: its windows climb with it. )
                n = 13
                for j in range(n):
                    s = -h + 2 * h * (j + 0.5) / n
                    y = -0.6 + 5.4 * (s + h) / (2 * h)
                    sheet(pane, F, s - 2.4, s + 2.4, y, max(y + 2.6, 6.6), 0.05, (j % 4) / 4, (j % 4 + 1) / 4, 0.002, 0.498)
            else:
                shops(F, (-1.0, 0, 5.4)[i], (6.4, 0, 9.6)[i], 6.1)
    y = floors(low, 7.9, 4.45, 7)
    crown(low, y + 1.1, 1.1, cream, 0.5)
    up = rect(22.6, 43.6, -32.6, 31.0)
    y2 = floors(up, y + 1.1, 3.25, 2, bay=6.3)
    crown(up, y2 + 1.1, 0.9, cream, 0.5)
    mid = rect(16.4, 22.6, -31.0, 31.0)
    for a, b in zip(mid, mid[1:] + mid[:1]):
        F = edge(a, b)
        flat(wall, F, -F.long / 2, F.long / 2, y, y + 3.4)
    gravel.poly(*[(x, y + 3.4, z) for x, z in reversed(mid)])
    # Raised corners, stepped, each with a panel and little finials.
    for R_, top in ((low, y + 1.1), (up, y2 + 1.1)):
        for i, (a, b) in enumerate(zip(R_, R_[1:] + R_[:1])):
            if i == 3:
                continue
            F = edge(a, b)
            h = F.long / 2
            for s in ((-1, 1) if F.long > 25 or R_ is up else ()):
                q = s * (h - 3.4)
                k.box(cream, (6.0, 2.3, 0.7), (q, top, -0.1), F)
                k.box(cream, (3.6, 1.2, 0.7), (q, top + 2.3, -0.1), F)
                k.box(cream, (6.4, 0.3, 0.95), (q, top + 2.15, -0.02), F)
                k.box(beige, (3.0, 1.1, 0.1), (q, top + 0.6, 0.28), F)
                for v in (-2.7, 2.7):
                    k.box(cream, (0.6, 1.1, 0.6), (q + v, top + 2.4, -0.1), F, 0.3)
    for x, z, a, b, c_ in ((30, -20, 6, 2.2, 5), (34, -4, 4, 1.6, 9), (31, 14, 7, 2.6, 5), (38, 22, 3, 1.4, 3)):
        k.box(steel if a < 5 else wall, (a, b, c_), (x, y2 + 1.1, z))
    for x, z in ((-30, -34), (-18, -30), (-4, -35), (-24, -22)):
        k.box(steel, (4.0, 1.5, 2.8), (x, LOW, z))
    for x, z in ((-26, 34), (-12, 36), (0, 33)):
        k.box(steel, (3.0, 1.3, 2.2), (x, 16.2, z))

    o = join([s.solid("hc" + str(i)) for i, s in enumerate((wall, pane, old, gravel))] + [k.node(name + "-kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 7.0, 0.55, 12, False)
    return o


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (0, 75, 0), 150, ((20, 8), (70, 10), (200, 12), (320, 25)), 900)

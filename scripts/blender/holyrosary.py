"""Holy Rosary Cathedral, Vancouver, for City Drive: brown sandstone of 1900 on Richards Street, two unequal towers with lanterns and blue-grey spires.
  python holyrosary.py OUT holy-rosary [preview]    ( x north-east out to Richards Street, -z out to Dunsmuir Street; y 0 Richards Street )
Its plan is the open map's, its heights the public lidar's; its look is from photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from angkor import Painted  # noqa: E402
from brickwork import bar, edge, mass as massed, rect  # noqa: E402
from gothic import gothic  # noqa: E402
from grand import ashlar  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402

BASE = -4.0


def build(name):
    k = Painted()
    rnd = np.random.default_rng(1900)
    wall = np.clip(ashlar(512, 512, 32, rnd, 0xa59c8b), 0, 1)
    tint = np.ones((512, 512, 3))
    for row in range(0, 512, 32):
        x = -int(rnd.integers(60))
        while x < 512:
            w = int(rnd.integers(40, 110))
            tint[row:row + 32, max(x, 0):max(x + w, 0)] = 0.90 + 0.16 * rnd.random()
            x += w
    stone = Skin(picture("vhr_wall", np.clip(wall * tint * (1 + 0.10 * noise((512, 512), 60, 60, rnd))[..., None], 0, 1), 0.92), 5.4)
    trim = Skin(picture("vhr_trim", np.clip(np.ones((64, 64, 3)) * rgb(0xb0a590) * (1 + 0.10 * noise((64, 64), 9, 9, rnd))[..., None], 0, 1), 0.9), 3.0)
    slate = np.ones((256, 256, 3)) * rgb(0x77766f) * (1 + 0.12 * noise((256, 256), 24, 24, rnd))[..., None]
    moss = np.clip(noise((256, 256), 40, 40, rnd) * 1.4 - 0.5, 0, 1)[..., None]
    slate = slate * (1 - moss * 0.45) + rgb(0x6f7650) * moss * 0.45
    scale = np.ones((256, 256, 3)) * rgb(0x8e9aa8) * (1 + 0.05 * noise((256, 256), 24, 24, rnd))[..., None]
    for img, rows in ((slate, 16), (scale, 16)):
        for r in range(0, 256, rows):
            img[r:r + 2] *= 0.72
            for x in range((r // rows % 2) * 8, 256, 16):
                img[r:r + rows, x:x + 1] *= 0.82
                if img is slate:
                    img[r:r + rows, x:x + 16] *= 0.93 + 0.14 * rnd.random()
    roof = Skin(picture("vhr_roof", np.clip(slate, 0, 1), 0.85), 4.0)
    tiles = Skin(picture("vhr_spire", np.clip(scale, 0, 1), 0.6), 3.0)
    zinc = Skin(picture("vhr_zinc", np.clip(np.ones((64, 64, 3)) * rgb(0xc9ced2) * (1 + 0.05 * noise((64, 64), 9, 9, rnd))[..., None], 0, 1), 0.6), 3.0)
    pave = Skin(picture("vhr_pave", np.clip(np.ones((128, 128, 3)) * rgb(0xa39d91) * (1 + 0.10 * noise((128, 128), 19, 19, rnd))[..., None], 0, 1), 0.95), 6.0)
    board, dark, door = mat("vhr_board", 0x6e6a62, 0.85), mat("vhr_dark", 0x24272b, 0.8), mat("vhr_door", 0x6d3f25, 0.6)
    glass, white, metal = mat("vhr_glass", 0x2c343f, 0.25), mat("vhr_tracery", 0xdcd9cf, 0.7), mat("vhr_metal", 0x98a4b1, 0.5)
    g = gothic(k, stone, trim, roof, board, glass, board, BASE)

    def traceried(F, s, y0, spring, w, lights=2, d=0.0, rim=0.32, fill=None):
        """A pointed window with pale stone bars, each light pointed too, and a ring in its head."""
        g.lancet(F, s, y0, spring, w, d, rim, fill)
        step = w / lights
        for i in range(1, lights):
            a = s + (i - lights / 2) * step
            k.pipe(white, [F(a, y0, d + 0.09), F(a, spring + 0.1, d + 0.09)], 0.055, 4)
        for i in range(lights):
            a = s + (i - (lights - 1) / 2) * step
            k.pipe(white, [F(a + step / 2 * q, spring + h * step, d + 0.09) for q, h in ((1, 0), (0.75, 0.5), (0, 0.95), (-0.75, 0.5), (-1, 0))], 0.05, 4)
        if lights > 1:
            r = w * 0.17
            c = [F(s + r * math.cos(math.tau * i / 10), spring + w * 0.56 + r * math.sin(math.tau * i / 10), d + 0.09) for i in range(11)]
            k.pipe(white, c, 0.05, 4)
        edge_ = [F(s + a, y, d + 0.08) for a, y in g.arch(w * 0.97, y0, spring)]
        k.pipe(white, edge_, 0.06, 4)

    def orders(F, s, y0, spring, w, n=2, d=0.0):
        """Mouldings one within another round an opening."""
        for i in range(n):
            p = g.arch(w + 0.75 + 0.62 * i, y0, spring, 6, 0.0)
            k.pipe(moulding, [F(s + a, y, d + 0.10 + 0.05 * i) for a, y in p], 0.17, 5)

    moulding = mat("vhr_mould", 0xa3967f, 0.9)

    def portal(F, s, y0, w, high):
        traceried(F, s, y0, y0 + high, w, 2, 0.0, 0.2, dark)
        orders(F, s, y0, y0 + high, w, 3)
        for q in (-1, 1):
            k.poly(door, F(s + q * w / 4 + w / 4 - 0.04, y0, 0.07), F(s + q * w / 4 - w / 4 + 0.04, y0, 0.07), F(s + q * w / 4 - w / 4 + 0.04, y0 + high - 0.1, 0.07), F(s + q * w / 4 + w / 4 - 0.04, y0 + high - 0.1, 0.07))

    def course(ring, y, out=0.16):
        k.band(moulding, ring, [(0, y - 0.18), (out, y - 0.12), (out, y + 0.05), (0, y + 0.28)])

    FLOOR = 2.0
    # Nave with its clerestory, the transept across it, side aisles under lower slopes.
    g.hall(-15.0, 17.6, -5.4, 5.6, 16.4, 23.6, "x", 0.45, (0, 0))
    g.hall(-14.3, -3.6, -16.3, 14.7, 16.0, 23.4, "z", 0.4, (0.25, 0.25))
    for z0, z1, side in ((-9.9, -5.2, -1), (5.4, 9.9, 1)):
        for x0, x1 in ((-3.8, 14.8), (-14.2, -14.0)):
            if x1 - x0 < 1:
                continue
            massed(stone, rect(x0, x1, z0, z1), BASE, 10.2, False)
            if side < 0:
                g.leaf((x1, 10.2, z0 - 0.4), (x0, 10.2, z0 - 0.4), (x0, 13.0, z1), (x1, 13.0, z1))
            else:
                g.leaf((x0, 10.2, z1 + 0.4), (x1, 10.2, z1 + 0.4), (x1, 13.0, z0), (x0, 13.0, z0))
        F = edge((-3.6, z0), (14.6, z0)) if side < 0 else edge((13.6, z1), (-3.8, z1))
        step = F.long / 4
        for i in range(4):
            traceried(F, (i - 1.5) * step, 4.6, 7.6, 1.9)
        for i in range(5):
            g.buttress(F, max(-F.long / 2 + 0.4, min(F.long / 2 - 0.4, (i - 2) * step)), 7.8, 0.85, 0.8)
        course(rect(-3.6, 14.6, z0, z1), 3.4)
        m = int(F.long / 0.8)
        for i in range(m):                                    # little stone blocks under the eaves
            bar(trim, F, (i - (m - 1) / 2) * F.long / m - 0.14, (i - (m - 1) / 2) * F.long / m + 0.14, 9.7, 10.05, 0, 0.28)
        F = edge((-3.6, -5.4), (14.6, -5.4)) if side < 0 else edge((14.6, 5.6), (-3.6, 5.6))
        for i in range(4):
            for q in (-1, 0, 1):
                g.lancet(F, (i - 1.5) * step + q * 1.0, 13.5, 15.0, 0.72, 0, 0.16)
            bar(trim, F, (i - 2) * step - 0.25, (i - 2) * step + 0.25, 12.6, 16.2, 0, 0.3)
        for i in range(m):
            bar(trim, F, (i - (m - 1) / 2) * F.long / m - 0.13, (i - (m - 1) / 2) * F.long / m + 0.13, 15.95, 16.3, 0, 0.25)
    # The transept's two fronts.
    for F in (edge((-14.3, -16.3), (-3.6, -16.3)), edge((-3.6, 14.7), (-14.3, 14.7))):
        traceried(F, 0, 9.6, 14.2, 4.2, 4, 0.0, 0.4)
        orders(F, 0, 9.6, 14.2, 4.2, 1)
        for q in (-1, 1):
            traceried(F, q * 2.5, 4.4, 6.6, 1.5)
            g.buttress(F, q * 4.85, 13.5, 1.1, 0.95)
        g.lancet(F, 0, 19.3, 20.4, 0.8, 0, 0.18, dark)
        bar(trim, F, -5.3, 5.3, 8.6, 8.95, 0, 0.2)
    for a, b in (((-3.6, -10.0), (-3.6, -16.3)), ((-3.6, 14.7), (-3.6, 10.0)), ((-14.3, -16.3), (-14.3, -10.0)), ((-14.3, 10.8), (-14.3, 14.7))):
        F = edge(b, a)
        traceried(F, 0, 10.6, 13.0, 1.5)
        traceried(F, 0, 4.4, 6.6, 1.5)
    k.pipe(metal, [(-8.95, 23.5, 0.1), (-8.95, 25.8, 0.1)], 0.12, 5, 0.05)
    # The rounded end behind, its roof a half cone.
    n, r, cx = 10, 5.0, -20.2
    pts = [(cx + r * math.cos(math.pi / 2 + math.pi * i / n), -0.4 + r * math.sin(math.pi / 2 + math.pi * i / n)) for i in range(n + 1)]
    pts = [(-14.0, 4.6)] + pts + [(-14.0, -5.4)]
    massed(stone, pts[::-1], BASE, 13.4, False)
    for (x0, z0), (x1, z1) in zip(pts, pts[1:]):
        if (x0, z0) == pts[0]:
            roof.poly((x1, 13.4, z1 + 0.3), (x0, 13.4, z0 + 0.3), (-14.0, 21.5, -0.4), (cx, 21.5, -0.4))
        elif (x1, z1) == pts[-1]:
            roof.poly((x1, 13.4, z1 - 0.3), (x0, 13.4, z0 - 0.3), (cx, 21.5, -0.4), (-14.0, 21.5, -0.4))
        else:
            out = lambda x, z: (cx + (x - cx) * 1.06, 13.4, -0.4 + (z + 0.4) * 1.06)
            roof.poly(out(x1, z1), out(x0, z0), (cx, 21.5, -0.4))
            g.lancet(edge((x0, z0), (x1, z1)) if edge((x0, z0), (x1, z1))(0, 0, 1)[0] < (x0 + x1) / 2 else edge((x1, z1), (x0, z0)), 0, 8.2, 10.8, 0.75, 0.0, 0.16)

    # The front between the towers: three doors deep in mouldings, the great window with its wheel, a gable with a saint's niche.
    Z = -2.1
    F = edge((19.0, 5.0 + Z), (19.0, -5.0 + Z))
    F = F if F(0, 0, 1)[0] > 19 else edge((19.0, -5.0 + Z), (19.0, 5.0 + Z))
    massed(stone, rect(12.0, 19.0, Z - 4.2, Z + 4.2), BASE, 19.5, False)
    for d, turn in ((0, 1), (-1.1, -1)):
        p = [F(4.2, 19.5, d), F(-4.2, 19.5, d), F(0, 26.0, d)]
        stone.poly(*(p if turn > 0 else p[::-1]))
    for q in (-1, 1):
        p = [F(q * 4.4, 19.3, 0.2), F(0, 26.3, 0.2), F(0, 26.3, -1.3), F(q * 4.4, 19.3, -1.3)]
        trim.poly(*(p if q > 0 else p[::-1]))
        k.pipe(moulding, [F(q * 4.3, 19.3, 0.14), F(0, 26.15, 0.14)], 0.22, 5)
    for a, b in (((-0.5, 0), (0.5, 0)), ((0, -0.7), (0, 0.8))):
        k.pipe(moulding, [F(a[0], 27.3 + a[1], -0.5), F(b[0], 27.3 + b[1], -0.5)], 0.17, 5)
    portal(F, 0, FLOOR, 2.3, 3.6)
    g.lancet(F, 0, 21.2, 22.8, 1.0, 0.0, 0.25, dark)
    k.turned(trim, [(0, 0), (0.3, 0), (0.26, 0.9), (0.2, 1.25), (0.13, 1.35), (0.17, 1.6), (0, 1.75)], 8, F(0, 21.25, 0.2))
    w, y0, spring = 5.0, 11.2, 14.7
    g.lancet(F, 0, y0, spring, w, 0.0, 0.3)
    orders(F, 0, y0, spring, w, 2)
    cy = 14.4
    for rr, wide in ((2.05, 0.1), (0.42, 0.09)):
        k.pipe(white, [F(rr * math.cos(math.tau * i / 28), cy + rr * math.sin(math.tau * i / 28), 0.12) for i in range(29)], wide, 5)
    for i in range(10):
        t = math.tau * i / 10
        k.pipe(white, [F(0.42 * math.cos(t), cy + 0.42 * math.sin(t), 0.12), F(1.35 * math.cos(t), cy + 1.35 * math.sin(t), 0.12)], 0.06, 4)
        a, b = t, t + math.tau / 10
        mid = (a + b) / 2
        k.pipe(white, [F(1.35 * math.cos(a), cy + 1.35 * math.sin(a), 0.12), F(1.8 * math.cos(a + 0.1), cy + 1.8 * math.sin(a + 0.1), 0.12), F(2.0 * math.cos(mid), cy + 2.0 * math.sin(mid), 0.12), F(1.8 * math.cos(b - 0.1), cy + 1.8 * math.sin(b - 0.1), 0.12), F(1.35 * math.cos(b), cy + 1.35 * math.sin(b), 0.12)], 0.06, 4)
    for x, y, rr in ((0, 17.4, 0.62), (-1.0, 17.0, 0.4), (1.0, 17.0, 0.4), (-1.85, 12.0, 0.5), (1.85, 12.0, 0.5), (0, 18.4, 0.3), (-0.75, 11.75, 0.42), (0.75, 11.75, 0.42)):
        k.pipe(white, [F(x + rr * math.cos(math.tau * i / 12), y + rr * math.sin(math.tau * i / 12), 0.12) for i in range(13)], 0.055, 4)
    k.pipe(white, [F(a * 0.98, y, 0.11) for a, y in g.arch(w, y0, spring, 10)], 0.08, 4)
    bar(trim, F, -4.2, 4.2, 10.6, 11.0, 0, 0.35)

    def tower(x, z, w, wall, lantern, gablet, tip, cross, high):
        """Four walls with props at the corners, a pale parapet, an eight-sided lantern of open arches, the spire."""
        ring = rect(x - w, x + w, z - w, z + w)
        massed(stone, ring, BASE, wall, False)
        for y in (3.4, 10.8):
            course(ring, y, 0.2)
        sides = [edge(a, b) for a, b in zip(ring, ring[1:] + ring[:1])]
        for F in sides:
            ahead = F(0, 0, 1)[0] > x + w + 0.5               # the side on Richards Street
            if ahead:
                portal(F, 0, FLOOR, 1.7, 3.2)
            else:
                traceried(F, 0, 4.7, 8.0, 2.1)
                orders(F, 0, 4.7, 8.0, 2.1, 1)
            traceried(F, 0, 13.4, 16.4, 1.55)
            orders(F, 0, 13.4, 16.4, 1.55, 2)
            if high:                                          # two tall louvred lights
                for q in (-0.75, 0.75):
                    g.lancet(F, q, 20.6, 26.0, 0.8, 0, 0.2, dark)
                    for i in range(12):
                        bar(trim, F, q - 0.36, q + 0.36, 20.8 + i * 0.45, 20.88 + i * 0.45, 0, 0.12, False)
                bar(trim, F, -w, w, 19.3, 19.6, 0, 0.2)
            for q in (-1, 1):
                g.buttress(F, q * (w - 0.55), 9.6, 1.0, 1.1)
                bar(stone, F, q * (w - 0.55) - 0.5, q * (w - 0.55) + 0.5, 10.4, wall - 2.2, 0, 0.35, False)
                p = [F(q * (w - 0.55) + 0.5, wall - 2.2, 0.35), F(q * (w - 0.55) - 0.5, wall - 2.2, 0.35), F(q * (w - 0.55), wall - 0.9, 0.05)]
                trim.poly(*p)
            # the parapet, pierced, and the white three-sided pieces at the corners
            bar(zinc, F, -w - 0.3, w + 0.3, wall - 0.35, wall, 0, 0.35)
            bar(zinc, F, -w - 0.2, w + 0.2, wall, wall + 1.1, -0.15, 0.2, False)
            m = int(2 * w / 0.62)
            for i in range(m):
                s = (i - (m - 1) / 2) * 2 * w / m
                k.poly(metal, F(s + 0.17, wall + 0.25, 0.21), F(s - 0.17, wall + 0.25, 0.21), F(s - 0.17, wall + 0.85, 0.21), F(s + 0.17, wall + 0.85, 0.21))
            for q in (-1, 1):
                p = [F(q * w + 0.65, wall - 1.0, 0.42), F(q * w - 0.65, wall - 1.0, 0.42), F(q * w, wall + 1.9, 0.12)]
                zinc.poly(*p)
        for sx in (-1, 1):
            for sz in (-1, 1):
                k.turned(metal, [(0.55, wall - 0.3), (0.5, wall + 1.1), (0, wall + 2.0)], 4, (x + sx * w, 0, z + sz * w))
        top_ = [(px, wall + 0.05, pz) for px, pz in reversed(ring)]
        pave.poly(*top_)
        # the lantern
        r = w * 0.86
        at = lambda i, q, y: (x + q * math.cos(math.tau * (i + 0.5) / 8), y, z + q * math.sin(math.tau * (i + 0.5) / 8))
        for i in range(8):
            a, b = at(i, r, 0), at(i + 1, r, 0)
            F = edge((a[0], a[2]), (b[0], b[2]))
            if (F(0, 0, 1)[0] - x) ** 2 + (F(0, 0, 1)[2] - z) ** 2 < r * r * 0.8:
                F = edge((b[0], b[2]), (a[0], a[2]))
            half = F.long / 2
            k.pipe(metal, [at(i, r, wall), at(i, r, gablet - 1.8)], 0.24, 6)
            k.turned(metal, [(0.26, gablet - 1.8), (0, gablet - 0.3)], 6, (at(i, r, 0)[0], 0, at(i, r, 0)[2]))
            k.poly(dark, F(half, wall, -0.35), F(-half, wall, -0.35), F(-half, lantern, -0.35), F(half, lantern, -0.35))
            bar(tiles, F, -half, half, wall, wall + 0.9, -0.3, 0.05)
            for q in (-half * 0.32, half * 0.32):             # each side two narrow lights under a gable
                p = [F(q + a, y, 0.02) for a, y in g.arch(half * 0.55, wall + 0.9, lantern - 1.2, 5)]
                k.pipe(metal, p, 0.09, 4)
            c = [F(half * 0.3 * math.cos(math.tau * j / 10), lantern + 0.15 + half * 0.3 * math.sin(math.tau * j / 10), 0.04) for j in range(11)]
            k.poly(dark, *c[:-1])
            k.pipe(metal, c, 0.08, 4)
            tiles.poly(F(half * 0.95, lantern - 0.6, 0), F(-half * 0.95, lantern - 0.6, 0), F(0, gablet, 0))
            for q in (-1, 1):
                k.pipe(metal, [F(q * half, lantern - 0.7, 0.06), F(0, gablet + 0.1, 0.06)], 0.13, 4)
            back = (x, (gablet + lantern) / 2 + 0.6, z)
            peak = F(0, gablet, 0)
            for q in (-1, 1):                                 # the gable's own little roof running back into the spire
                foot = F(q * half, lantern - 0.6, 0)
                p = [foot, peak, (x + (peak[0] - x) * 0.35, gablet, z + (peak[2] - z) * 0.35)]
                tiles.poly(*(p if q > 0 else p[::-1]))
        # the spire, a collar with points three quarters up, a cap, the cross
        neck = lantern + (tip - lantern) * 0.60
        cap = lantern + (tip - lantern) * 0.93
        rr = lambda y: r * 1.02 * (1 - (y - lantern) / (tip + (tip - lantern) * 0.05 - lantern))
        steps = [lantern - 0.6, neck] + [cap, tip]
        for lo, hi in zip(steps, steps[1:]):
            for i in range(8):
                p = [at(i, rr(lo), lo), at(i, max(rr(hi), 0.05), hi), at(i + 1, max(rr(hi), 0.05), hi), at(i + 1, rr(lo), lo)]
                tiles.poly(*p)
        for i in range(8):
            k.pipe(metal, [at(i, rr(lantern) + 0.02, lantern), at(i, rr(cap) + 0.02, cap)], 0.07, 4)
            if high:
                m = [at(i, rr(neck) * 1.12, neck), at(i + 1, rr(neck) * 1.12, neck)]
                mid = [(m[0][j] + m[1][j]) / 2 for j in range(3)]
                p = [m[0], (x + (mid[0] - x) * 0.93, neck + 1.9, z + (mid[2] - z) * 0.93), m[1]]
                tiles.poly(*p)
        k.band(metal, [(at(i, rr(neck), 0)[0], at(i, rr(neck), 0)[2]) for i in range(8)], [(0, neck - 0.35), (0.16, neck - 0.25), (0.16, neck + 0.05), (0, neck + 0.15)]) if high else None
        k.turned(metal, [(rr(cap) + 0.02, cap - 0.2), (rr(cap) + 0.2, cap), (rr(cap) + 0.2, cap + 0.25), (0.12, tip), (0.07, tip + 0.6)], 8, (x, 0, z))
        k.pipe(metal, [(x, tip, z), (x, cross, z)], 0.09, 5)
        arm = cross - (cross - tip) * 0.34
        k.pipe(metal, [(x, arm, z - (cross - tip) * 0.24), (x, arm, z + (cross - tip) * 0.24)], 0.09, 5)

    tower(17.2, 5.7, 3.9, 28.5, 33.6, 39.0, 61.0, 65.5, True)
    tower(16.6, -7.5, 2.75, 22.4, 26.8, 31.0, 42.5, 46.2, False)

    # Steps up from Richards Street, a low wall with stone posts before them.
    for i in range(5):
        massed(trim, rect(18.5, 23.4 - 0.4 * i, -9.6 + 0.3 * i, 8.8 - 0.3 * i), BASE, FLOOR - 0.36 * (4 - i), True, 0.0, pave)
    for z in (-11.0, -7.4, -4.0, -0.2, 3.4, 7.2, 10.4):
        k.box(moulding, (0.75, 1.9, 0.75), (24.3, 0, z))
        k.turned(moulding, [(0.62, 1.9), (0.62, 2.05), (0, 2.9)], 4, (24.3, 0, z))
    for a, b in ((-11.0, -7.4), (7.2, 10.4)):
        k.box(moulding, (0.4, 1.0, b - a), (24.3, 0, (a + b) / 2))

    skins = [skin.solid("vhr" + str(i)) for i, skin in enumerate((stone, trim, roof, tiles, zinc, pave))]
    o = join(skins + [k.node(name + "-kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 7.0, 0.55, 12, False)
    return o


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (2, 25, -1), 95, ((155, 3), (320, 12), (125, 20), (30, 40)), 900)

"""The two stone churches at Burrard and Nelson Streets, Vancouver, for City Drive: First Baptist ( 1911, Burke, Horwood and White ) with its wide front of
three doors, and St Andrew's-Wesley ( 1933, Twizell and Twizell ) with its great traceried window and square tower.
  python burrardchurches.py OUT first-baptist|st-andrews-wesley [preview]    ( x 44.5 degrees from north: Burrard Street between them, Nelson Street z plus )
Plans are OpenStreetMap's, heights the public lidar's; their look is from photos looked at only. Sides in no photo are plain."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402
from angkor import Painted  # noqa: E402
from brickwork import bar, edge, mass as massed, rect  # noqa: E402
from gothic import gothic  # noqa: E402
from grand import ashlar  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import shade  # noqa: E402
from mathutils import Matrix  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402

BASE = -5.0


class Church:
    def __init__(self, tag, wall, trim, roof, seams, course):
        k, rnd = self.k, self.rnd = Painted(), np.random.default_rng(1911)
        img = np.clip(ashlar(512, 512, course, rnd, wall), 0, 1)
        tint = np.ones((512, 512, 3))
        for row in range(0, 512, course):
            x = -int(rnd.integers(60))
            while x < 512:
                w = int(rnd.integers(40, 120))
                tint[row:row + course, max(x, 0):max(x + w, 0)] = 0.92 + 0.14 * rnd.random() + np.array([0.02, 0, -0.03]) * rnd.random()
                x += w
        img = img * tint * (1 + 0.08 * noise((512, 512), 60, 60, rnd) + 0.06 * noise((512, 512), 4, 4, rnd))[..., None]
        self.stone = Skin(picture(tag + "_wall", np.clip(img, 0, 1), 0.93), 6.0)
        self.trim = Skin(picture(tag + "_trim", np.clip(np.ones((64, 64, 3)) * rgb(trim) * (1 + 0.10 * noise((64, 64), 9, 9, rnd))[..., None], 0, 1), 0.9), 3.0)
        top = np.ones((256, 256, 3)) * rgb(roof) * (1 + 0.07 * noise((256, 256), 24, 24, rnd))[..., None]
        if seams:
            for x in range(0, 256, 32):
                top[:, x:x + 3] *= 1.16
                top[:, x + 3:x + 7] *= 0.66
        else:
            for r in range(0, 256, 16):
                top[r:r + 2] *= 0.72
                for x in range((r // 16 % 2) * 8, 256, 16):
                    top[r:r + 16, x:x + 16] *= 0.92 + 0.15 * rnd.random()
        self.roof = Skin(picture(tag + "_roof", np.clip(top, 0, 1), 0.75), 4.0)
        self.pave = Skin(picture(tag + "_pave", np.clip(np.ones((64, 64, 3)) * rgb(0xa9a59c) * (1 + 0.10 * noise((64, 64), 9, 9, rnd))[..., None], 0, 1), 0.95), 6.0)
        self.board, self.dark, self.door = mat(tag + "_board", 0x5d5a55, 0.85), mat(tag + "_dark", 0x20242a, 0.8), mat(tag + "_door", 0x7a4322, 0.6)
        self.glass, self.bars, self.rail = mat(tag + "_glass", 0x3b4c50, 0.2), mat(tag + "_bars", trim, 0.85), mat(tag + "_rail", 0x2b2c2e, 0.6)
        self.stain = [mat(tag + "_stain" + str(i), c, 0.3) for i, c in enumerate((0x5f8a86, 0x51708c, 0x8a7a4a, 0x6b8a63))]
        self.g = gothic(k, self.stone, self.trim, self.roof, self.board, self.glass, self.board, BASE)

    def gable(self, F, half, eave, ridge, wide=0.55, proud=0.25):
        """A gable's stone coping, standing over the roof behind it."""
        for q in (-1, 1):
            p = [F(q * half, eave + 0.1, proud), F(0, ridge + 0.5, proud), F(0, ridge + 0.5, -wide), F(q * half, eave + 0.1, -wide)]
            self.trim.poly(*(p if q > 0 else p[::-1]))
            p = [F(q * half, eave - 0.35, proud), F(0, ridge + 0.02, proud), F(0, ridge + 0.5, proud), F(q * half, eave + 0.1, proud)]
            self.trim.poly(*(p if q > 0 else p[::-1]))
            p = [F(q * half, eave - 0.35, -wide), F(0, ridge + 0.02, -wide), F(0, ridge + 0.5, -wide), F(q * half, eave + 0.1, -wide)]
            self.trim.poly(*(p[::-1] if q > 0 else p))

    def window(self, F, s, y0, spring, w, lights=2, d=0.0, rim=0.3, stained=False, wheel=True):
        """A pointed window with stone bars: lights with pointed heads, and rings above them."""
        k, g = self.k, self.g
        g.lancet(F, s, y0, spring, w, d, rim)
        step, r = w / lights, 0.05 + 0.012 * w
        for i in range(lights):
            a = s + (i - (lights - 1) / 2) * step
            if i:
                k.pipe(self.bars, [F(a - step / 2, y0, d + 0.1), F(a - step / 2, spring + 0.1, d + 0.1)], r, 4)
            k.pipe(self.bars, [F(a + step / 2 * q, spring - 0.1 + h * step, d + 0.1) for q, h in ((1, 0), (0.75, 0.5), (0, 0.95), (-0.75, 0.5), (-1, 0))], r * 0.8, 4)
            if stained:
                n = max(2, round((spring - y0) / 0.9))
                for j in range(n):
                    a0, a1 = y0 + (spring - y0) * (j + 0.08) / n, y0 + (spring - y0) * (j + 0.92) / n
                    k.poly(self.stain[int(self.rnd.integers(4))], F(a + step * 0.38, a0, d + 0.05), F(a - step * 0.38, a0, d + 0.05), F(a - step * 0.38, a1, d + 0.05), F(a + step * 0.38, a1, d + 0.05))
        if wheel and lights > 1:
            for x, y, q in ((0, 0.60, 0.17), (-0.21, 0.36, 0.09), (0.21, 0.36, 0.09)) if lights > 3 else ((0, 0.60, 0.15),):
                k.pipe(self.bars, [F(s + x * w + q * w * math.cos(math.tau * i / 10), spring + y * w + q * w * math.sin(math.tau * i / 10), d + 0.1) for i in range(11)], r * 0.8, 4)

    def doorway(self, F, s, y0, w, high, rings=2):
        g, k = self.g, self.k
        g.lancet(F, s, y0, y0 + high, w, 0.0, 0.3, self.dark)
        for i in range(rings):
            k.pipe(self.bars, [F(s + a, y, 0.12 + 0.07 * i) for a, y in g.arch(w + 0.8 + 0.7 * i, y0, y0 + high)], 0.2, 5)
        for q in (-1, 1):
            a, b = s + q * w / 4 + w / 4 - 0.05, s + q * w / 4 - w / 4 + 0.05
            k.poly(self.door, F(a, y0, 0.07), F(b, y0, 0.07), F(b, y0 + high - 0.15, 0.07), F(a, y0 + high - 0.15, 0.07))
        k.poly(self.glass, *[F(s + a * 0.86, max(y, y0 + high) , 0.075) for a, y in g.arch(w, y0, y0 + high) if y >= y0 + high])

    def pier(self, x, z, w, high, cap=0.35):
        """A square corner turret with a stepped cap."""
        ring = rect(x - w, x + w, z - w, z + w)
        massed(self.stone, ring, BASE, high, False)
        big = rect(x - w - 0.15, x + w + 0.15, z - w - 0.15, z + w + 0.15)
        massed(self.trim, big, high - 0.1, high + cap, True, 0, self.trim)
        massed(self.stone, rect(x - w * 0.6, x + w * 0.6, z - w * 0.6, z + w * 0.6), high + cap, high + cap + 0.8, True, 0, self.trim)

    def course(self, F, s0, s1, y, high=0.3, out=0.2):
        bar(self.trim, F, s0, s1, y, y + high, 0, out)

    def steps(self, F, s0, s1, top, n, tread=0.36):
        """Broad steps out from a wall, a landing at their head."""
        for i in range(n):
            d = 1.6 + tread * (n - i)
            bar(self.pave, F, s0 + 0.03 * i, s1 - 0.03 * i, BASE, top * (i + 1) / n, 0.02 * i, d, False)

    def done(self, name, cx, cz):
        """One mesh, moved so that its own middle is at 0."""
        parts = [s.solid(name[:3] + str(i)) for i, s in enumerate((self.stone, self.trim, self.roof, self.pave))]
        o = join(parts + [self.k.node(name + "-kit", 0.01, 1.0, 1, ground=False)], name)
        shade(o, 7.0, 0.55, 12, False)
        o.data.transform(Matrix.Translation((-cx, cz, 0)))
        return o


def baptist(name):
    c = Church("fbc", 0xb3aea3, 0xb9b3a6, 0x6a6b6c, False, 40)
    g, k, stone, trim = c.g, c.k, c.stone, c.trim
    # The nave, its gable to Burrard Street; the hall behind it along the lane, its gable to Nelson Street.
    g.hall(-22.5, 3.6, 27.6, 50.0, 9.0, 19.0, "x", 0.4, (-0.3, -0.3))
    g.hall(-2.9, 15.9, 28.9, 65.6, 6.6, 13.4, "z", 0.4, (-0.3, -0.3))
    F = edge((-22.5, 50.0), (-22.5, 27.6))                    # ( its s runs from the tower to the lane )
    c.gable(F, 11.2, 9.0, 19.0)
    # Front: three doors, a band, three stained lights in one great blind arch, a slit in the gable.
    for s in (-4.4, 0.0, 4.4):
        c.doorway(F, s, 0.4, 2.5, 2.4)
    c.course(F, -11.2, 11.2, 5.9, 0.35, 0.25)
    k.pipe(c.bars, [F(a, y, 0.1) for a, y in g.arch(8.4, 6.3, 9.8, 10)], 0.34, 6)
    for s, spring, w in ((0, 11.4, 1.9), (-2.7, 9.6, 1.8), (2.7, 9.6, 1.8)):
        c.window(F, s, 7.0, spring, w, 1, 0, 0.3, True, False)
    g.lancet(F, 0, 15.0, 16.6, 0.7, 0, 0.3, c.dark)
    for s in (-7.8, 7.8):
        k.poly(c.dark, F(s + 0.35, 1.6, 0.04), F(s - 0.35, 1.6, 0.04), F(s - 0.35, 3.0, 0.04), F(s + 0.35, 3.0, 0.04))
    c.steps(F, -7.5, 7.5, 0.4, 3)
    # Stepped shoulders at both ends of both gables.
    for x, z, h in ((-22.0, 28.0, 12.0), (-22.0, 48.6, 14.5), (3.0, 29.0, 15.0), (3.0, 48.8, 15.0)):
        c.pier(x, z, 1.15, h)
    F = edge((3.6, 27.6), (3.6, 50.0))
    c.gable(F, 11.2, 9.0, 19.0)
    # Along its side, windows between props.
    F = edge((-22.5, 27.6), (-3.0, 27.6))
    for i in range(4):
        c.window(F, (i - 1.5) * 4.6, 3.2, 5.8, 2.0, 2)
    for i in range(5):
        g.buttress(F, (i - 2) * 4.6, 6.6, 0.9, 0.8)
    F = edge((-3.0, 50.0), (-15.0, 50.0))
    for i in range(3):
        c.window(F, (i - 1) * 3.9, 2.8, 5.8, 2.2, 2)
    for i in range(4):
        g.buttress(F, (i - 1.5) * 3.9, 6.6, 0.9, 0.8)
    # The tower at the corner: slits, tall belfry lights in pairs, a pierced parapet between four piers.
    tower(c, -18.7, 53.5, 3.6, 23.6, 14.6, 20.0, 1.25, (0.9, 0.9, 0.9, 0.9))
    F = edge((-22.3, 57.1), (-22.3, 49.9))
    g.lancet(F, 0, 8.4, 10.6, 0.8, 0, 0.25)
    k.poly(c.dark, F(0.45, 2.0, 0.04), F(-0.45, 2.0, 0.04), F(-0.45, 3.6, 0.04), F(0.45, 3.6, 0.04))
    F = edge((-15.1, 57.1), (-22.3, 57.1))
    c.doorway(F, 0, -1.0, 1.8, 2.2, 1)
    g.lancet(F, 0, 8.4, 10.6, 0.8, 0, 0.25)
    # The hall's front and long side, and a low porch in the corner by Nelson Street.
    F = edge((15.9, 65.6), (-2.9, 65.6))
    c.gable(F, 9.4, 6.6, 13.4)
    c.window(F, 0, 1.6, 5.8, 4.6, 4, 0, 0.35)
    for s in (-6.4, 6.4):
        c.window(F, s, 0.4, 2.6, 1.7, 2)
    for s in (-8.9, -3.9, 3.9, 8.9):
        g.buttress(F, s, 5.6, 0.9, 0.8)
    F = edge((15.9, 28.9), (15.9, 65.6))
    for i in range(8):
        for y in (-1.4, 2.6):
            c.window(F, (i - 3.5) * 4.4, y, y + 1.7, 1.7, 2, 0, 0.22, False, False)
    F = edge((-2.9, 61.0), (-2.9, 50.0))
    for s in (-3.2, 0.6):
        c.window(F, s, 0.6, 3.2, 1.8, 2)
    massed(stone, rect(-9.0, -2.9, 61.6, 65.7), BASE, 3.0, True, 0, c.roof)
    F = edge((-9.0, 65.7), (-9.0, 61.6))
    c.doorway(F, 0, -1.6, 1.6, 2.0, 1)
    F = edge((-2.9, 65.7), (-9.0, 65.7))
    c.window(F, 0, -0.6, 0.8, 1.6, 2)
    return c.done(name, -3.5, 46.0)


def tower(c, x, z, w, wall, y0, spring, wide, more):
    """A square tower: a pair of tall louvred lights on every side, a pierced parapet, a pier at each corner ( `more` its height over the parapet )."""
    g, k = c.g, c.k
    ring = rect(x - w, x + w, z - w, z + w)
    massed(c.stone, ring, BASE, wall, True, 0.4, c.roof)
    sides = [edge(a, b) for a, b in zip(ring, ring[1:] + ring[:1])]
    for F in sides:
        for q in (-1, 1):
            c.window(F, q * w * 0.33, y0, spring, wide, 2, 0, 0.22, False, False)
            k.pipe(c.bars, [F(q * w * 0.33 + a, y, 0.12) for a, y in g.arch(wide + 0.5, y0, spring)], 0.13, 5)
            for j in range(7):
                y = y0 + (spring - y0) * (j + 0.5) / 7
                bar(c.stone, F, q * w * 0.33 - wide / 2, q * w * 0.33 + wide / 2, y, y + 0.16, 0, 0.09, False)
        c.course(F, -w, w, y0 - 1.0, 0.35, 0.22)
        c.course(F, -w, w, wall - 0.4, 0.45, 0.3)
        c.course(F, -w, w, wall + 1.25, 0.3, 0.2)
        n = int(w * 2 / 0.62)
        for i in range(n + 1):
            s = (i - n / 2) * 0.62
            bar(c.trim, F, s - 0.13, s + 0.13, wall, wall + 1.3, -0.3, 0.05, False)
        bar(c.trim, F, -w, w, wall + 1.2, wall + 1.55, -0.35, 0.05)
    for (a, b), m in zip(((-1, -1), (1, -1), (1, 1), (-1, 1)), more):
        c.pier(x + a * (w - 0.35), z + b * (w - 0.35), 0.75, wall + 1.6 + m)


def wesley(name):
    c = Church("saw", 0x918f8b, 0xb4b1aa, 0x7f6d67, True, 32)
    g, k, stone, trim = c.g, c.k, c.stone, c.trim
    x0, x1, mid = -70.6, -57.4, -64.0
    # The nave from Nelson Street to its far end, the transept across it, aisles low on both sides, rooms round the far end.
    g.hall(x0, x1, 10.6, 58.8, 15.2, 21.4, "z", 0.4, (-0.3, -0.3))
    g.hall(-79.7, -46.2, 17.0, 33.0, 10.4, 18.6, "x", 0.4, (-0.3, -0.3))
    massed(stone, rect(-79.8, -70.6, 10.8, 17.0), BASE, 14.6, True, 0, c.roof)
    massed(stone, rect(-57.4, -46.4, 10.6, 17.0), BASE, 9.6, True, 0, c.roof)
    for a, b, side in ((-79.5, x0, -1), (x1, -53.6, 1)):
        z1 = 58.8 if side < 0 else 52.0
        massed(stone, rect(a, b, 33.0, z1), BASE, 6.4, False)
        if side < 0:
            g.leaf((a - 0.4, 6.4, 33.0), (a - 0.4, 6.4, z1 - 0.4), (b, 8.4, z1 - 0.4), (b, 8.4, 33.0))
        else:
            g.leaf((b + 0.4, 6.4, z1), (b + 0.4, 6.4, 33.0), (a, 8.0, 33.0), (a, 8.0, z1))
        F = edge((a, z1), (a, 33.0)) if side < 0 else edge((b, 33.0), (b, z1))
        n = 5 if side < 0 else 4
        step = F.long / n
        for i in range(n):
            c.window(F, (i - (n - 1) / 2) * step, 1.6, 3.8, 1.9, 2)
        for i in range(n + 1):
            g.buttress(F, max(0.4 - F.long / 2, min(F.long / 2 - 0.4, (i - n / 2) * step)), 5.0, 0.9, 0.8)
        F = edge((x0, 58.8), (x0, 33.0)) if side < 0 else edge((x1, 33.0), (x1, 52.0))
        for i in range(n):
            c.window(F, (i - (n - 1) / 2) * F.long / n, 9.6, 12.0, 2.3, 3)
            bar(stone, F, (i - n / 2) * F.long / n - 0.35, (i - n / 2) * F.long / n + 0.35, 7.0, 14.0, 0, 0.6)
    # The transept's fronts: one tall window, props that step in, small lights below.
    for F in (edge((-46.2, 17.0), (-46.2, 33.0)), edge((-79.7, 33.0), (-79.7, 17.0))):
        c.gable(F, 8.0, 10.4, 18.6)
        c.window(F, 0, 6.0, 10.6, 4.6, 4, 0, 0.4)
        k.pipe(c.bars, [F(a, y, 0.14) for a, y in g.arch(5.6, 5.8, 10.6, 8)], 0.2, 5)
        c.course(F, -8, 8, 4.6)
        for s in (-7.4, -3.8, 3.8, 7.4):
            g.buttress(F, s, 11.0 if abs(s) < 5 else 8.6, 1.1, 0.95)
        for s in (-5.6, -1.4, 1.4, 5.6):
            c.window(F, s, 1.2, 2.9, 1.1, 1, 0, 0.2, False, False)
        g.lancet(F, 0, 15.2, 16.2, 0.7, 0, 0.25, c.dark)
    for z, turn in ((17.0, 1), (33.0, -1)):
        for a, b in ((-79.7, x0), (x1, -46.2)):
            F = edge((a, z), (b, z)) if turn > 0 else edge((b, z), (a, z))
            c.window(F, 0, 8.4 if turn < 0 else 16, 9.4 if turn < 0 else 16.2, 1.6 if turn < 0 else 0.3, 2, 0, 0.2, False, False)
    F = edge((x0, 10.6), (x1, 10.6))
    c.gable(F, 6.6, 15.2, 21.4)
    c.window(F, 0, 7.0, 13.0, 5.0, 5, 0, 0.4)
    # The front on Nelson Street: the great window deep in its arch, a pierced band, the doors under a tall arch, a pier at each shoulder.
    F = edge((x1, 58.8), (x0, 58.8))
    c.gable(F, 6.6, 15.2, 21.4)
    for s in (-6.1, 6.1):
        bar(stone, F, s - 0.9, s + 0.9, BASE, 15.6, 0, 1.0)
        bar(trim, F, s - 1.0, s + 1.0, 9.0, 9.5, 0, 1.15)
        bar(trim, F, s - 1.0, s + 1.0, 15.6, 16.1, -0.5, 1.1)
        bar(stone, F, s - 0.7, s + 0.7, 16.1, 17.6, -0.4, 0.8)
        bar(trim, F, s - 0.8, s + 0.8, 17.6, 18.0, -0.5, 0.9)
    c.window(F, 0, 8.0, 12.2, 6.8, 7, 0, 0.45, True)
    for i in range(2):
        k.pipe(c.bars, [F(a, y, 0.16 + 0.16 * i) for a, y in g.arch(7.9 + 0.8 * i, 7.6, 12.2, 9)], 0.24, 5)
    k.poly(c.glass, F(0.55, 18.0, 0.06), F(-0.55, 18.0, 0.06), F(-0.55, 19.4, 0.06), F(0.55, 19.4, 0.06))
    c.course(F, -0.9, 0.9, 19.4, 0.25)
    c.course(F, -0.9, 0.9, 17.75, 0.25)
    c.course(F, -5.2, 5.2, 6.0, 0.25, 0.35)
    c.course(F, -5.2, 5.2, 7.1, 0.3, 0.4)
    for i in range(12):
        bar(trim, F, (i - 5.5) * 0.88 - 0.11, (i - 5.5) * 0.88 + 0.11, 6.2, 7.2, 0, 0.3, False)
    for i in range(3):
        k.pipe(c.bars, [F(a, y, 0.14 + 0.16 * i) for a, y in g.arch(5.4 + 0.8 * i, 1.4, 3.6, 8)], 0.24, 5)
    k.poly(c.dark, *[F(a, y, 0.05) for a, y in g.arch(5.2, 1.4, 3.6)])
    for s in (-1.25, 1.25):
        c.doorway(F, s, 1.4, 2.0, 2.4, 1)
    c.steps(F, -5.0, 5.0, 1.4, 8)
    for s in (-5.6, 5.6):
        bar(stone, F, s - 0.6, s + 0.6, BASE, 2.2, 0, 4.4)
        bar(trim, F, s - 0.75, s + 0.75, 2.2, 2.5, 0, 4.55)
    for s in (-1.7, 0, 1.7):
        k.pipe(c.rail, [F(s, 1.4, 1.8), F(s, 2.35, 1.8), F(s, 1.0, 4.6), F(s, 0, 4.6)], 0.045, 5)
    # The aisle's end beside it, with a parapet that steps down.
    F = edge((x0, 58.8), (-79.5, 58.8))
    for a, b, h in ((-4.45, -1.5, 10.2), (-1.5, 1.6, 8.6), (1.6, 4.45, 7.2)):
        bar(stone, F, a, b, 6.0, h, -0.8, 0.02)
        bar(trim, F, a - 0.1, b + 0.1, h, h + 0.3, -0.95, 0.15)
    c.window(F, 0, 1.6, 4.0, 1.8, 2)
    g.buttress(F, 4.0, 5.6, 1.0, 0.9)
    # The tower: door, a square light, a pointed one, the belfry; its one pier by the street taller than the rest.
    X, Z, w = -56.5, 55.4, 3.5
    tower(c, X, Z, w, 27.0, 18.6, 24.0, 1.7, (1.2, 0.9, 1.0, 2.6))
    for F, front in ((edge((X + w, Z + w), (X - w, Z + w)), True), (edge((X + w, Z - w), (X + w, Z + w)), False)):
        c.window(F, 0, 9.0, 11.2, 1.5, 2, 0, 0.3)
        c.course(F, -w, w, 6.4, 0.3)
        c.course(F, -w, w, 14.4, 0.3)
        for s in (-w + 0.55, w - 0.55):
            bar(stone, F, s - 0.55, s + 0.55, BASE, 13.6, 0, 0.7)
            bar(trim, F, s - 0.65, s + 0.65, 13.6, 14.0, 0, 0.8)
            bar(trim, F, s - 0.62, s + 0.62, 5.8, 6.2, 0, 0.8)
        if front:
            k.poly(c.glass, F(0.75, 2.4, 0.05), F(-0.75, 2.4, 0.05), F(-0.75, 4.9, 0.05), F(0.75, 4.9, 0.05))
            for s in (-0.75, 0, 0.75):
                bar(trim, F, s - 0.09, s + 0.09, 2.3, 5.0, 0, 0.12, False)
            c.course(F, -0.95, 0.95, 4.9, 0.25)
            c.course(F, -0.95, 0.95, 2.1, 0.25)
        else:
            c.doorway(F, 0, 0.9, 1.9, 2.4, 2)
            c.steps(F, -1.9, 1.9, 0.9, 5)
    # A niche with a pointed hood between tower and gable.
    F = edge((x1, 58.8), (x0, 58.8))
    g.lancet(F, -6.1, 10.2, 11.4, 0.8, 1.0, 0.25, c.dark)
    return c.done(name, -63.0, 35.0)


if __name__ == "__main__":
    folder, name = sys.argv[1], sys.argv[2]
    reset()
    first = name == "first-baptist"
    export(os.path.join(folder, name + ".glb"), [(baptist if first else wesley)(name)])
    if len(sys.argv) > 3:
        if first:
            look(sys.argv[3], (0, 8, 0), 62, ((275, 4), (335, 12), (90, 25), (225, 30)), 900)
        else:
            look(sys.argv[3], (0, 9, 0), 72, ((5, 4), (50, 12), (230, 25), (300, 25)), 900)

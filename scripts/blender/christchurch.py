"""Christ Church Cathedral, Vancouver, for City Drive: low brown sandstone walls under one great steep roof of grey metal, a gabled porch, a transept with its broad window.
  python christchurch.py OUT vancouver-christ-church [preview]    ( x north-east along Burrard Street, -z out to that street, -x to Georgia Street; y 0 Georgia Street's ground )
Its plan is the open map's, its heights the public lidar's; its look is from photos looked at only. The slim bell tower is only a plain stand-in: no photo of it was at hand."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from angkor import Painted  # noqa: E402
from brickwork import bar, edge as wound, mass as massed, rect  # noqa: E402
from grand import ashlar  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402

BASE = -5.0


def edge(a, b):
    return wound(b, a)


def build(name):
    k = Painted()
    rnd = np.random.default_rng(29)
    # sandstone, every block a brown or a grey of its own
    wall = np.clip(ashlar(512, 512, 40, rnd, 0xb0a08c), 0, 1)
    tint = np.ones((512, 512, 3))
    for row in range(0, 512, 40):
        x = -int(rnd.integers(60))
        while x < 512:
            w = int(rnd.integers(50, 120))
            tint[row:row + 40, max(x, 0):max(x + w, 0)] = 0.90 + 0.15 * rnd.random() + np.array([0.03, 0, -0.04]) * rnd.random()
            x += w
    stone = Skin(picture("vcc_wall", np.clip(wall * tint * (1 + 0.10 * noise((512, 512), 60, 60, rnd))[..., None], 0, 1), 0.92), 3.6)
    trim = Skin(picture("vcc_trim", np.clip(np.ones((64, 64, 3)) * rgb(0xb9a88c) * (1 + 0.10 * noise((64, 64), 9, 9, rnd))[..., None], 0, 1), 0.9), 3.0)
    zinc = np.ones((256, 256, 3)) * rgb(0x9aa3aa) * (1 + 0.05 * noise((256, 256), 20, 20, rnd))[..., None]
    for x in range(0, 256, 32):
        zinc[:, x:x + 3] *= 1.13
        zinc[:, x + 3:x + 7] *= 0.68
    roof = Skin(picture("vcc_roof", np.clip(zinc, 0, 1), 0.6), 4.0)
    pave = Skin(picture("vcc_pave", np.clip(np.ones((128, 128, 3)) * rgb(0xaaa59b) * (1 + 0.10 * noise((128, 128), 19, 19, rnd))[..., None], 0, 1), 0.95), 6.0)
    board, dark, white = mat("vcc_board", 0x4b3a2e, 0.8), mat("vcc_dark", 0x2c2a29, 0.8), mat("vcc_white", 0xeeebe2, 0.6)
    glass, rail = mat("vcc_glass", 0x2f3b4b, 0.25), mat("vcc_rail", 0xb9bdc0, 0.4)
    stains = [mat("vcc_stain" + str(i), c, 0.35) for i, c in enumerate((0x2f4468, 0x5c2f36, 0x34544a, 0x6b5a32))]
    pale, hedge = mat("vcc_leaded", 0x55636c, 0.3), mat("vcc_hedge", 0x43602f, 0.95)
    sea = mat("vcc_spire", 0x8fb9c4, 0.25)

    def arch(w, y0, spring, n=6, grow=0.0):
        """The outline of a pointed window, from its right foot over its head to its left foot: (across, up)."""
        r = w * 1.06                                          # each side a part of a circle struck from beyond the middle
        c, top = r - w / 2, []
        end = math.acos(c / r)
        for i in range(n + 1):
            a = end * i / n
            top.append((-c + r * math.cos(a), spring + r * math.sin(a)))
        side = [(w / 2, y0)] + top
        pts = side + [(-a, y) for a, y in reversed(side[:-1])]
        return [(a * (1 + grow / w * 2), y + (grow if y > y0 else 0)) for a, y in pts]

    def lancet(F, s, y0, spring, w, d=0.0, rim=0.14, fill=None):
        pts = arch(w, y0, spring)
        k.poly(fill or stains[int(rnd.integers(4))] if fill or rnd.random() < 0.0 else glass, *[F(s + a, y, d + 0.03) for a, y in pts])
        path = arch(w, y0, spring, 6, rim * 0.6)
        for (a, y), (b, h) in zip(path, path[1:]):
            trim.poly(F(s + a, y, d + 0.1), F(s + a * (1 + 2 * rim / w), y + (rim if y > y0 else 0), d + 0.1), F(s + b * (1 + 2 * rim / w), h + (rim if h > y0 else 0), d + 0.1), F(s + b, h, d + 0.1))
            trim.poly(F(s + b, h, d + 0.1), F(s + b, h, d), F(s + a, y, d), F(s + a, y, d + 0.1))
        bar(trim, F, s - w / 2 - 0.2, s + w / 2 + 0.2, y0 - 0.22, y0, d, d + 0.2)

    def great(F, s, y0, spring, w, lights, d=0.0):
        """A broad window: a row of dark leaded lights under one round arch, a ring of long stones about it."""
        pts = [(w / 2, y0)] + [(w / 2 * math.cos(math.pi * i / 16), spring + w / 2 * math.sin(math.pi * i / 16)) for i in range(17)] + [(-w / 2, y0)]
        k.poly(glass, *[F(s + a, y, d + 0.03) for a, y in pts])
        for i in range(16):
            a, b = (math.pi * (i + 0.04) / 16, math.pi * (i + 0.96) / 16)
            trim.poly(*[F(s + q * math.cos(t), spring + q * math.sin(t), d + 0.12) for q, t in ((w / 2, a), (w / 2 + 0.62, a), (w / 2 + 0.62, b), (w / 2, b))])
        for q in (-1, 1):
            bar(trim, F, s + q * (w / 2 + 0.16) - 0.16, s + q * (w / 2 + 0.16) + 0.16, y0, spring, d, d + 0.12, False)
        bar(trim, F, s - w / 2 - 0.4, s + w / 2 + 0.4, y0 - 0.3, y0, d, d + 0.28)
        head = lambda a: max(y for (p, y), (q, h) in zip(pts, pts[1:]) if min(p, q) - 1e-6 <= a <= max(p, q) + 1e-6)
        step = w / lights
        for i in range(lights):
            a = (i - (lights - 1) / 2) * step
            tall = min(head(max(-w / 2, min(w / 2, a - step * 0.4))), head(max(-w / 2, min(w / 2, a + step * 0.4))))
            low = y0 + 0.15
            while low < tall - 0.3:
                up = min(low + 0.85, tall - 0.12)
                k.poly(stains[int(rnd.integers(4))] if rnd.random() < 0.3 else pale, F(s + a + step * 0.36, low, d + 0.05), F(s + a - step * 0.36, low, d + 0.05), F(s + a - step * 0.36, up, d + 0.05), F(s + a + step * 0.36, up, d + 0.05))
                low += 0.95
        for i in range(1, lights):
            a = (i - lights / 2) * step
            bar(trim, F, s + a - 0.08, s + a + 0.08, y0, head(a), d, d + 0.14, False)

    def buttress(F, s, high, deep=0.95, wide=0.75):
        """A stone prop against the wall, its head sloped, with a step half way."""
        for lo, hi, out in ((BASE, high * 0.55, deep), (high * 0.55 - 0.1, high, deep * 0.6)):
            a, b = s - wide / 2, s + wide / 2
            stone.poly(F(b, lo, out), F(a, lo, out), F(a, hi, out), F(b, hi, out))
            stone.poly(F(b, lo, 0), F(b, lo, out), F(b, hi, out), F(b, hi + out * 0.9, 0))
            stone.poly(F(a, lo, out), F(a, lo, 0), F(a, hi + out * 0.9, 0), F(a, hi, out))
            trim.poly(F(b + 0.05, hi, out + 0.06), F(a - 0.05, hi, out + 0.06), F(a - 0.05, hi + out * 0.9 + 0.06, 0), F(b + 0.05, hi + out * 0.9 + 0.06, 0))

    def leaf(*p):
        """A sheet of the roof: its metal above, dark boards below."""
        roof.poly(*p)
        k.poly(board, *[(x, y - 0.22, z) for x, y, z in reversed(p)])
        for a, b in zip(p, p[1:] + p[:1]):
            k.poly(board, a, (a[0], a[1] - 0.22, a[2]), (b[0], b[1] - 0.22, b[2]), b)

    def hall(x0, x1, z0, z1, eave, ridge, along, over=0.5, ends=(0.5, 0.5)):
        """Four walls with two gables, and a roof standing out past them."""
        ring = rect(x0, x1, z0, z1)
        massed(stone, ring, BASE, eave, False)
        if along == "x":
            mid, half = (z0 + z1) / 2, (z1 - z0) / 2
            low = eave - over * (ridge - eave) / half + 0.12
            for x, turn in ((x0, 1), (x1, -1)):
                p = [(x, eave, z0), (x, eave, z1), (x, ridge, mid)]
                stone.poly(*(p if turn > 0 else p[::-1]))
            a, b = x0 - ends[0], x1 + ends[1]
            leaf((b, low, z0 - over), (a, low, z0 - over), (a, ridge + 0.12, mid), (b, ridge + 0.12, mid))
            leaf((a, low, z1 + over), (b, low, z1 + over), (b, ridge + 0.12, mid), (a, ridge + 0.12, mid))
            k.pipe(rail, [(a, ridge + 0.14, mid), (b, ridge + 0.14, mid)], 0.13, 5)
        else:
            mid, half = (x0 + x1) / 2, (x1 - x0) / 2
            low = eave - over * (ridge - eave) / half + 0.12
            for z, turn in ((z0, 1), (z1, -1)):
                p = [(x1, eave, z), (x0, eave, z), (mid, ridge, z)]
                stone.poly(*(p if turn > 0 else p[::-1]))
            a, b = z0 - ends[0], z1 + ends[1]
            leaf((x0 - over, low, a), (x0 - over, low, b), (mid, ridge + 0.12, b), (mid, ridge + 0.12, a))
            leaf((x1 + over, low, b), (x1 + over, low, a), (mid, ridge + 0.12, a), (mid, ridge + 0.12, b))
            k.pipe(rail, [(mid, ridge + 0.14, a), (mid, ridge + 0.14, b)], 0.13, 5)
        return ring

    def verge(F, half, eave, ridge, d):
        """The broad dark boards up the slopes of a gable."""
        for q in (-1, 1):
            p = [F(q * (half + 0.55), eave - 0.75, d), F(0, ridge - 0.12, d), F(0, ridge - 0.72, d), F(q * (half + 0.55), eave - 1.35, d)]
            k.poly(board, *(p if q > 0 else p[::-1]))

    # The nave, Georgia Street to its far end, and the transept through it.
    nave = hall(-25.3, 25.2, -2.8, 10.6, 8.4, 15.1, "x")
    cross = hall(-10.1, 1.2, -9.6, 15.9, 6.2, 12.1, "z")
    # Its side aisles under lower slopes of the same roof.
    for x0, x1, z, eave in ((-19.1, -10.0, -5.6, 5.6), (1.1, 16.6, -8.4, 5.8)):
        massed(stone, rect(x0, x1, z, -2.5), BASE, eave, False)
        rise = 8.55
        leaf((x1 + 0.35, eave - 0.2, z - 0.45), (x0 - 0.35, eave - 0.2, z - 0.45), (x0 - 0.35, rise, -2.6), (x1 + 0.35, rise, -2.6))
        for x, turn in ((x0, 1), (x1, -1)):
            p = [(x, eave, z), (x, eave, -2.6), (x, rise - 0.15, -2.6)]
            stone.poly(*(p if turn > 0 else p[::-1]))
    massed(stone, rect(1.1, 16.7, 9.0, 11.0), BASE, 7.4, False)
    leaf((0.8, 7.2, 11.4), (17.0, 7.2, 11.4), (17.0, 9.5, 9.7), (0.8, 9.5, 9.7))

    # The porch by the corner of Burrard Street: half timber over stone, a white cross, two dark doors.
    hall(-24.8, -18.5, -7.6, 0, 4.7, 9.3, "z", 0.55, (0.7, 0))
    F = edge((-18.5, -7.6), (-24.8, -7.6))
    verge(F, 3.15, 4.7, 9.3, 0.55)
    k.poly(board, F(2.75, 4.95, 0.06), F(-2.75, 4.95, 0.06), F(0, 8.85, 0.06))
    for s in (-1.9, -1.0, 1.0, 1.9):
        high = 4.95 + 3.9 * (1 - abs(s) / 2.75)
        k.poly(dark, F(s + 0.33, 5.1, 0.09), F(s - 0.33, 5.1, 0.09), F(s - 0.33, high - (0.75 if s < 0 else 0.3), 0.09), F(s + 0.33, high - (0.3 if s < 0 else 0.75), 0.09))
    k.pipe(white, [F(0, 5.35, 0.18), F(0, 7.75, 0.18)], 0.13, 4)
    k.pipe(white, [F(-0.68, 6.95, 0.18), F(0.68, 6.95, 0.18)], 0.13, 4)
    bar(trim, F, -3.2, 3.2, 4.6, 4.95, 0, 0.25)
    lancet(F, 0, 1.15, 3.0, 2.2, 0.0, 0.3, dark)
    for q in (-1, 1):
        k.poly(board, F(q * 0.55 + 0.48, 1.15, 0.07), F(q * 0.55 - 0.48, 1.15, 0.07), F(q * 0.55 - 0.48, 3.2, 0.07), F(q * 0.55 + 0.48, 3.2, 0.07))
        buttress(F, q * 2.75, 3.6)

    # The transept's front to Burrard Street, and the one behind.
    for F in (edge((1.2, -9.6), (-10.1, -9.6)), edge((-10.1, 15.9), (1.2, 15.9))):
        verge(F, 5.65, 6.2, 12.1, 0.42)
        great(F, 0, 2.1, 4.9, 4.7, 7)
        for q in (-1, 1):
            buttress(F, q * 5.2, 4.2)
        k.poly(dark, F(1.25, 9.0, 0.05), F(-1.25, 9.0, 0.05), F(0, 10.9, 0.05))     # ( boards with gaps, high in the gable )
        for i in range(4):
            wide = 1.3 * (1 - i * 0.24)
            bar(trim, F, -wide, wide, 8.95 + i * 0.46, 9.05 + i * 0.46, 0, 0.12, False)
        lancet(F, -1.4, -2.7, -1.2, 1.5, 0, 0.35, dark)
        k.poly(glass, F(3.4, -2.2, 0.03), F(1.4, -2.2, 0.03), F(1.4, -0.4, 0.03), F(3.4, -0.4, 0.03))
        bar(trim, F, 1.2, 3.6, -0.4, -0.1, 0, 0.14)
        bar(trim, F, -5.6, 5.6, 0.7, 0.92, 0, 0.12)
    # Georgia Street's end: tall lights between props, and the far end the same.
    for x, turn in ((-25.3, 1), (25.2, -1)):
        F = edge((x, -2.8), (x, 10.6)) if turn > 0 else edge((x, 10.6), (x, -2.8))
        verge(F, 6.7, 8.4, 15.1, 0.42)
        for s, up in ((-2.9, 7.3), (-1.45, 8.5), (0, 9.4), (1.45, 8.5), (2.9, 7.3)):
            lancet(F, s, 3.0, up, 0.95, 0, 0.18)
        for s in (-6.2, -4.1, 4.1, 6.2):
            buttress(F, s, 6.4, 1.2, 0.85)
        lancet(F, -5.15, 2.6, 5.4, 0.7)
        lancet(F, 5.15, 2.6, 5.4, 0.7)
        bar(trim, F, -6.7, 6.7, 2.2, 2.45, 0, 0.14)
    # Along the sides: lancets in pairs, a prop between.
    def side(a, b, n, sill, spring, high):
        F = edge(a, b)
        step = F.long / n
        for i in range(n):
            s = (i - (n - 1) / 2) * step
            for q in (-1, 1):
                lancet(F, s + q * 0.6, sill, spring, 0.72)
        for i in range(n + 1):
            buttress(F, max(-F.long / 2 + 0.4, min(F.long / 2 - 0.4, (i - n / 2) * step)), high, 0.8, 0.65)
    side((-10.1, -5.6), (-18.4, -5.6), 3, 2.3, 4.1, 3.9)
    side((16.6, -8.4), (1.2, -8.4), 5, 1.6, 3.9, 3.9)
    side((-25.3, 10.6), (-10.1, 10.6), 5, 3.0, 5.8, 5.8)
    side((1.2, 11.0), (16.7, 11.0), 5, 2.4, 5.2, 5.2)
    side((25.2, -2.8), (16.6, -2.8), 2, 3.0, 5.8, 5.8)

    # Two three-sided dormers on the slope to Burrard Street between porch and transept; past it a gabled window over the aisle, square lights to the hall below.
    for x in (-16.4, -12.6):
        zf, yf, h, w = -0.9, 10.45, 1.75, 1.35
        back = zf + h                                         # ( the roof climbs one for one )
        k.poly(dark, (x + w - 0.2, yf, zf), (x - w + 0.2, yf, zf), (x, yf + h - 0.25, zf))
        leaf((x - w - 0.15, yf - 0.05, zf - 0.35), (x - w - 0.15, yf - 0.05, zf + 0.3), (x, yf + h, back + 0.2), (x, yf + h, zf - 0.35))
        leaf((x + w + 0.15, yf - 0.05, zf + 0.3), (x + w + 0.15, yf - 0.05, zf - 0.35), (x, yf + h, zf - 0.35), (x, yf + h, back + 0.2))
    hall(3.2, 7.2, -8.55, -3.0, 6.0, 8.6, "z", 0.35, (0.35, 0))
    F = edge((7.2, -8.55), (3.2, -8.55))
    verge(F, 2.0, 6.0, 8.6, 0.25)
    for s, up in ((-0.95, 5.5), (0, 6.5), (0.95, 5.5)):
        lancet(F, s, 4.2, up, 0.6, 0.0, 0.12)
    F = edge((16.6, -8.4), (1.2, -8.4))
    for i in range(5):
        s = (i - 2) * F.long / 5
        k.poly(glass, F(s + 1.0, -2.6, 0.17), F(s - 1.0, -2.6, 0.17), F(s - 1.0, -0.4, 0.17), F(s + 1.0, -0.4, 0.17))
        bar(trim, F, s - 1.2, s + 1.2, -0.4, -0.1, 0, 0.25)
    k.pipe(dark, [(25.0, 15.1, 3.9), (25.0, 16.7, 3.9)], 0.07, 4)
    k.pipe(dark, [(25.0, 16.2, 3.5), (25.0, 16.2, 4.3)], 0.07, 4)

    # The terrace before the porch and its broad steps down to the street, with rails.
    massed(trim, rect(-25.2, -10.4, -12.6, -2.6), BASE, 1.12, True, 0.0, pave)
    for i in range(7):
        massed(trim, rect(-24.8, -17.6, -12.6 - 0.36 * (i + 1), -12.5 - 0.36 * i), BASE, 1.12 - 0.17 * (i + 1), True, 0.0, pave)
    for x in (-24.6, -21.2, -17.8):
        k.pipe(rail, [(x, 1.12, -12.2), (x, 2.05, -12.2), (x, 2.05, -12.6), (x, 0.85, -15.1), (x, -0.1, -15.1)], 0.045, 5)
    massed(stone, rect(-17.4, -10.2, -14.2, -12.4), BASE, 1.3, False)
    top = [(-10.3, 1.3, -14.1), (-17.3, 1.3, -14.1), (-17.3, 1.3, -11.4), (-10.3, 1.3, -11.4)]
    k.poly(hedge, *top)
    for i in range(12):
        for z, big in ((-13.5, 0.62), (-12.2, 0.8)):
            k.ball(hedge, big, (-16.8 + i * 0.55 + 0.2 * rnd.random(), 1.35, z + 0.2 * rnd.random()), (1.0, 0.85, 1.0), 7, 5)
    for a, b in (((-25.1, -12.5), (-25.1, -8.2)), ((-10.5, -12.5), (-10.5, -10.6))):
        k.pipe(rail, [(a[0], 2.05, a[1]), (b[0], 2.05, b[1])], 0.045, 5)
        for j in range(4):
            z = a[1] + (b[1] - a[1]) * j / 3
            k.pipe(rail, [(a[0], 1.1, z), (a[0], 2.05, z)], 0.04, 4)

    # The bell tower behind: a plain slim frame of steel with pale glass, narrowing to its point.
    x, z, w = 19.4, 12.6, 1.9
    massed(stone, rect(x - w, x + w, z - w, z + w), BASE, 4.0, True, 0.0, pave)
    at = lambda q, r, y: (x + q * w * (1 if y < 18 else max(0.02, (28 - y) / 10)), y, z + r * w * (1 if y < 18 else max(0.02, (28 - y) / 10)))
    for q, r in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
        k.pipe(rail, [at(q, r, 4), at(q, r, 18), at(q, r, 28)], 0.14, 5)
        a, b = (q, r), ((-r), q)
        for lo, hi in ((11, 14.4), (14.6, 18), (18.2, 21.4), (21.6, 24.4), (24.6, 27.4)):
            k.poly(sea, at(*b, lo), at(*a, lo), at(*a, hi), at(*b, hi))
            k.poly(sea, *[(x + (u - x) * 0.93, y, z + (v - z) * 0.93) for u, y, v in (at(*a, lo), at(*b, lo), at(*b, hi), at(*a, hi))])
        for y in (7.5, 11, 14.5, 18, 21.5, 24.5):
            k.pipe(rail, [at(*a, y), at(*b, y)], 0.08, 4)
    for q, y in ((-0.7, 8.4), (0.7, 8.4), (0, 9.0)):
        k.turned(dark, [(0.62, y), (0.45, y + 0.5), (0.3, y + 0.95), (0, y + 1.05)], 10, (x + q, 0, z))

    skins = [skin.solid("vcc" + str(i)) for i, skin in enumerate((stone, trim, roof, pave))]
    o = join(skins + [k.node(name + "-kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 7.0, 0.55, 12, False)
    return o


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (0, 6, 2), 62, ((235, 6), (295, 14), (60, 25), (260, 40)), 900)

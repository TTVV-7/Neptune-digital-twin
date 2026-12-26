"""The Marine Building for City Drive: Vancouver's art deco tower of 1930, buff brick stepping back to white terracotta crowns and a
pale green copper cap, with its lower wing down Burrard Street and its stone podium toward the harbour.
  python marine.py OUT marine-building [preview]    ( x north-east down Burrard Street, z south-east; y 0 the street on the harbour side )
Every step's height is off the public lidar, its outline off OpenStreetMap; its look is from photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from angkor import Painted  # noqa: E402
from grand import ashlar, bricks, copper  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import blur, look, noise, picture, rgb  # noqa: E402

V = np.array
CLAY = 0xe6dcc8
A, B, C = 66.3, 70.3, 74.1                                     # the three steps of the shoulders
BASE = 13.8                                                    # the stone at the foot, on Burrard
FOOT = -3.0


def lit(high, colour, deep=1.0):
    """A cast clay relief: heights 0 to 1 to a picture lit from its top left."""
    gy, gx = np.gradient(blur(high, 1))
    c = rgb(colour) * np.clip(0.93 - deep * (gx * 2.2 + gy * 3.4) - 0.16 * (1 - high), 0.35, 1.25)[..., None]
    return np.clip(c, 0, 1)


def frieze():
    """Scallops over a run of flowers and waves, 3.2 m by 1.6."""
    H, W = 256, 512
    rnd = np.random.default_rng(4)
    y, x = np.mgrid[0:H, 0:W].astype(float)
    h = np.full((H, W), 0.45)
    for i in range(4):                                         # flowers, each in its ring
        cx, cy = 64 + 128 * i, 150
        r, a = np.hypot(x - cx, y - cy), np.arctan2(y - cy, x - cx)
        h = np.where(r < 54, 0.25, h)
        h = np.where(np.abs(r - 54) < 5, 0.95, h)
        h = np.where(r < 26 + 18 * np.abs(np.cos((4 if i % 2 else 3) * a)), 0.85 - r / 130, h)
        h = np.where(r < 9, 1, h)
        gap = np.abs(x - (128 * i)) + np.abs(y - 150) * 0.45
        h = np.where((gap < 30) & (gap % 12 < 7), 0.9, h)
    top = (y < 78) & (y > 14)
    s = np.hypot((x % 64) - 32, y - 78)
    h = np.where(top, np.where((s < 32) & (s % 11 < 6), 0.95, 0.35), h)
    h = np.where((y < 12) | (y > 240) | (np.abs(y - 84) < 5), 1, h)
    c = lit(h, CLAY, 0.8) * (1 + 0.05 * noise((H, W), 40, 60, rnd))[..., None]
    return picture("mar_frieze", np.clip(c, 0, 1), 0.7)


def panes():
    """Eight sash windows and, under them, four tall ones; each with the shade of its reveal and its sill."""
    H, W = 768, 1024
    rnd = np.random.default_rng(8)
    c = np.ones((H, W, 3)) * rgb(0xd8ccb4)
    for i in range(8):
        a = c[0:256, 128 * i:128 * (i + 1)]
        y, x = np.mgrid[0:256, 0:128]
        g = rgb(0x6f8797) + (rgb(0x1d252c) - rgb(0x6f8797)) * np.clip(y / 235, 0, 1)[..., None] ** 0.6
        g = g * (1 + 0.16 * noise((256, 128), 60, 40, rnd))[..., None]
        if i % 8 in (1, 2, 4, 5, 7):
            g = np.where((y < rnd.uniform(60, 190))[..., None], rgb(0xb9b3a2) * rnd.uniform(0.78, 1.0), g)
        a[:238] = g[:238]
        bar = (x < 9) | (x > 118) | (y < 8) | (np.abs(y - 122) < 5) | (y > 229)
        a[bar & (y < 238)] = rgb(0x4a4238)
        a[(y < 16) | ((x < 7) & (y < 238))] *= 0.45
        a[250:] *= 0.62
    for i in range(4):
        a = c[256:, 256 * i:256 * (i + 1)]
        y, x = np.mgrid[0:512, 0:256]
        g = rgb(0x637a88) + (rgb(0x1a2026) - rgb(0x637a88)) * np.clip(y / 500, 0, 1)[..., None]
        g = g * (1 + 0.2 * noise((512, 256), 90, 60, rnd))[..., None]
        a[:] = g
        a[(x < 10) | (x > 246) | (np.abs(x % 82 - 4) < 4) | (y % 100 < 7) | (y > 500)] = rgb(0x4b4334)
        panel = (y > 215) & (y < 300)
        a[panel] = (rgb(0x5d6a55) * (0.9 + 0.3 * (np.abs((x + y) % 40 - 20) / 20))[..., None])[panel]
        a[(y < 14) | (x < 9)] *= 0.45
    return picture("mar_panes", np.clip(c, 0, 1), 0.24)


def door():
    """The great arch: rays of the sun over a ship coming in, bronze doors under it; 7.2 m by 11.4."""
    H, W = 912, 576
    rnd = np.random.default_rng(5)
    y, x = np.mgrid[0:H, 0:W].astype(float)
    cx, cy = W / 2, 330.0
    r, a = np.hypot(x - cx, y - cy), np.arctan2(cy - y, x - cx)
    n = np.floor(a / (math.pi / 15))
    c = np.where((n % 2 == 0)[..., None], rgb(0xd9b45c), rgb(0x3f6f78)) * (0.72 + 0.4 * np.clip(r / 290, 0, 1))[..., None]
    c[(np.abs((a / (math.pi / 15)) % 1) < 0.07)] = rgb(0x6b5327)
    ship = (np.abs(x - cx) < 60 - 0.32 * (y - 215)) & (y > 215) & (y < 335)       # the bow, head on
    c[ship] = (rgb(0xcdbb8d) * (1 - 0.35 * (x > cx))[..., None])[ship]
    c[(r < 118) & (r > 108) & (y < cy)] = rgb(0x8a6a2c)
    low = y >= cy
    c[low] = (rgb(0xcfc0a2) * (1 + 0.06 * noise((H, W), 40, 40, rnd))[..., None])[low]
    pane = low & (np.abs(x - cx) < 190) & (y > 372)
    g = rgb(0x4e5c5c) + (rgb(0x171b1c) - rgb(0x4e5c5c)) * np.clip((y - 372) / 500, 0, 1)[..., None]
    c[pane] = g[pane]
    bar = pane & ((np.abs((x - cx) % 76 - 38) > 33) | ((y - 372) % 180 < 12))
    c[bar] = rgb(0x8d6c33)
    gilt = low & (y < 372) & (np.abs((x + 3 * np.abs((y % 24) - 12)) % 36 - 18) < 8)
    c[gilt] = rgb(0xb9924a)
    side = low & (np.abs(x - cx) > 190) & (np.abs(x - cx) < 262)
    k = ((x // 24 + y // 24) % 2 == 0) & side
    c[k] *= 0.8
    return picture("mar_door", np.clip(c * (1 + 0.05 * noise((H, W), 6, 6, rnd))[..., None], 0, 1), 0.5)


def build(name):
    k = Painted()
    rnd = np.random.default_rng(3)
    brick = Skin(picture("mar_brick", np.clip(bricks(512, 512, 8, rnd, 0xa38c75, 0x826c59), 0, 1), 0.92), 5.0)
    white = Skin(picture("mar_clay", np.clip(ashlar(512, 512, 64, rnd, CLAY), 0, 1), 0.72), 4.0)
    pale = Skin(picture("mar_base", np.clip(ashlar(512, 512, 52, rnd, 0xd3cab8), 0, 1), 0.8), 5.6)
    flower, pane = Skin(frieze(), 1.0), Skin(panes(), 1.0)
    gate, green = Skin(door(), 1.0), Skin(copper("mar_copper", 0xa9c4b0, 0x86a893, 6), 5.2)
    top = Skin(picture("mar_top", np.clip(np.ones((64, 64, 3)) * rgb(0x8d8a83) * (1 + 0.08 * noise((64, 64), 9, 9, rnd))[..., None], 0, 1), 0.95), 9.0)
    dark = mat("mar_dark", 0x3b3a36, 0.6)

    def edge(a, b):
        """A wall's own frame going a to b in ( x, z ), its outside on the left: s along from its middle, y, d out of it."""
        a, b = V(a, float), V(b, float)
        t = (b - a) / np.linalg.norm(b - a)
        out, mid = V((t[1], -t[0])), (a + b) / 2
        F = lambda s, y, d=0.0: (mid[0] + t[0] * s + out[0] * d, y, mid[1] + t[1] * s + out[1] * d)  # noqa: E731
        F.long = float(np.linalg.norm(b - a))
        return F

    def sheet(skin, F, s0, s1, y0, y1, d, u0, u1, v0, v1):
        i = len(skin.pts)
        skin.pts += [F(s0, y0, d), F(s1, y0, d), F(s1, y1, d), F(s0, y1, d)]
        skin.at += [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
        skin.faces.append((i + 3, i + 2, i + 1, i))

    def bar(skin, F, s0, s1, y0, y1, d0, d1, under=True):
        """A block on a wall from d0 out to d1: its front, sides, top and underside."""
        skin.poly(F(s1, y0, d1), F(s0, y0, d1), F(s0, y1, d1), F(s1, y1, d1))
        skin.poly(F(s0, y0, d1), F(s0, y0, d0), F(s0, y1, d0), F(s0, y1, d1))
        skin.poly(F(s1, y0, d0), F(s1, y0, d1), F(s1, y1, d1), F(s1, y1, d0))
        skin.poly(F(s0, y1, d0), F(s1, y1, d0), F(s1, y1, d1), F(s0, y1, d1))
        if under:
            skin.poly(F(s0, y0, d1), F(s1, y0, d1), F(s1, y0, d0), F(s0, y0, d0))

    def mass(skin, ring, y0, y1, roof=True, drop=0.0):
        """A block over a plan that runs with its outside on the left ( clockwise seen from above, z down the page )."""
        for a, b in zip(ring, ring[1:] + ring[:1]):
            F = edge(a, b)
            h = F.long / 2
            skin.poly(F(h, y0), F(-h, y0), F(-h, y1), F(h, y1))
        if roof:
            for tri in ([0, 1, 2, 3],) if len(ring) == 4 else roof:
                top.poly(*[(ring[i][0], y1 - drop, ring[i][1]) for i in reversed(tri)])

    def rect(x0, x1, z0, z1):
        return [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]

    def window(F, s, y, d, w=1.3, h=2.1):
        i = int(rnd.integers(8))
        sheet(pane, F, s - w / 2, s + w / 2, y - h / 2 - 0.12, y + h / 2, d + 0.03, i / 8 + 0.002, (i + 1) / 8 - 0.002, 2 / 3 + 0.002, 0.999)

    def tall(F, s, y0, y1, d, w=1.7):
        i = int(rnd.integers(4))
        sheet(pane, F, s - w / 2, s + w / 2, y0, y1, d + 0.03, i / 4, (i + 1) / 4, 0.001, 2 / 3 - 0.002)

    def ribbon(F, s0, s1, y0, y1, d):
        n = max(1, round((s1 - s0) / ((y1 - y0) * 2)))
        sheet(flower, F, s0, s1, y0, y1, d, 0, n, 0.01, 0.99)

    def drip(F, s, y, d, w=0.95, long=3.0, out=0.16):
        """Terracotta running down a pier in steps, narrower as it goes."""
        for i, (q, h) in enumerate(((1, 0.42), (0.66, 0.74), (0.34, 1.0))):
            bar(white, F, s - w * q / 2, s + w * q / 2, y - long * h, y - long * ((0, 0.42, 0.74)[i]), d, d + out)

    def crown(F, s0, s1, y1, d, gaps, high=1.7, fancy=True, long=3.0, wrap=(0, 0)):
        """The white head of a step: a band of flowers, a parapet over it, drips between its windows. gaps: where the drips are."""
        o = 0.18
        bar(white, F, s0 - wrap[0] * o, s1 + wrap[1] * o, y1 - high, y1 + 0.45, d - 0.5, d + o)
        if fancy:
            ribbon(F, s0 + 0.1, s1 - 0.1, y1 - high + 0.12, y1 - 0.05, d + o + 0.02)
        bar(white, F, s0 - wrap[0] * (o + 0.1), s1 + wrap[1] * (o + 0.1), y1 + 0.1, y1 + 0.45, d, d + o + 0.12)
        for g in gaps:
            drip(F, g, y1 - high, d, long=long, out=o)

    # The plan: a tower of two arms, its long face on Hastings Street ( x -14 ) and its door on Burrard ( z 15.4 ).
    X0, X1, X2, Z0, Z1, Z2 = -14.0, 5.2, 13.6, -15.2, -0.7, 15.4
    L = lambda i, j=0.0: [(X0 + i, Z0 + i), (X1 - j, Z0 + i), (X1 - j, Z1), (X2 - i, Z1), (X2 - i, Z2 - i), (X0 + i, Z2 - i)]  # noqa: E731
    two = [[0, 1, 2, 5], [2, 3, 4, 5]]
    mass(brick, L(1.0, 0.4), FOOT, C, two)
    wa, wb = 6.5, 3.3                                          # a shoulder's outer block and the one behind it

    def corner(x, z, sx, sz, a, b):
        """A shoulder where two faces meet: the block to A, the wider one set in behind it to B."""
        mass(brick, rect(*sorted((x, x + sx * a)), *sorted((z, z + sz * a))), FOOT, A, True, 0.2)
        i = 0.5
        mass(brick, rect(*sorted((x + sx * i, x + sx * (a + b))), *sorted((z + sz * i, z + sz * (a + b)))), FOOT, B, True, 0.2)

    corner(X0, Z0, 1, 1, wa, wb)
    corner(X0, Z2, 1, -1, wa, wb)
    corner(X2, Z2, -1, -1, wa, wb)
    corner(X1, Z0, -1, 1, wa, 2.0)
    mass(brick, rect(X0 + wa, X1 - wa, Z0, Z0 + 3), FOOT, A, True, 0.2)                           # the harbour face is flat across
    mass(brick, rect(X0 + wa + wb, X1 - wa - 2.0, Z0 + 0.5, Z0 + 3), FOOT, B, True, 0.2)

    rows = [62.6 - 3.5 * i for i in range(20)]

    def front(F, low, bay):
        """A great face: pairs of windows in its shoulders, one beside each, four between ribs in the middle under a crown of their own."""
        h = F.long / 2
        inner = h - wa - wb
        n = 4
        cols = [(-inner + inner * 2 * (i + 0.5) / n) for i in range(n)]
        ribs = [(-inner + inner * 2 * i / n) for i in range(n + 1)]
        pair = [q * (h - wa / 2 + e) for q in (-1, 1) for e in (-1.0, 1.0)]
        one = [q * (inner + wb / 2) for q in (-1, 1)]
        for y in rows:
            if y < low + 1.6:
                break
            for s in pair:
                window(F, s, y, 0)
            for s in one:
                window(F, s, y, -0.5)
            for s in cols:
                window(F, s, y, bay if y < 58 else -1.0, 1.45)
        for s in pair + one:
            window(F, s, 67.4, -0.5)
        for s in cols:
            window(F, s, 67.4, -1.0, 1.45)
            window(F, s, 71.0, -1.0, 1.45)
        for s in one + [q * (h - wa / 2 + e) for q in (-1, 1) for e in (-1.2, 1.2)]:
            window(F, s, 72.0, -1.0, 1.2, 1.5)
        # The middle bay to 59 m, five ribs, a crown of terracotta like a row of battlements.
        bar(brick, F, -inner, inner, low - 0.5, 58.0, -1.0, bay)
        for s in ribs:
            bar(brick, F, s - 0.36, s + 0.36, low, 56.4, bay, bay + 0.3, False)
            bar(brick, F, s - 0.32, s + 0.32, 58, 72.6, -1.0, -0.72, False)
            bar(white, F, s - 0.5, s + 0.5, 56.0, 60.0, bay - 0.6, bay + 0.45)
            drip(F, s, 56.0, bay + 0.29, 0.86, 2.6, 0.12)
        for a, b in zip(ribs, ribs[1:]):
            bar(white, F, a + 0.5, b - 0.5, 57.0, 59.0, bay - 0.6, bay + 0.22)
            sheet(flower, F, a + 0.5, b - 0.5, 57.05, 58.9, bay + 0.24, 0, 0.5, 0.01, 0.99)
            for y in rows:                                     # patterned brick under the sills
                if low + 2 < y < 57:
                    bar(brick, F, a + 0.6, b - 0.6, y - 1.95, y - 1.35, bay, bay + 0.1, False)
        # Its top panel, above the shoulders.
        bar(white, F, -inner, inner, 73.0, 75.6, -1.8, -0.62)
        ribbon(F, -inner + 0.2, inner - 0.2, 73.5, 75.0, -0.6)
        for s in ribs:
            bar(white, F, s - 0.42, s + 0.42, 72.2, 75.9, -1.0, -0.5)
            drip(F, s, 72.4, -0.72, 0.8, 2.8, 0.1)
        for q in (-1, 1):
            a, b = sorted((q * h, q * (h - wa)))
            mid = (a + b) / 2
            crown(F, a, b, A, 0, [a + 0.55, mid, b - 0.55], wrap=(q < 0, q > 0))
            a, b = sorted((q * (h - 0.5), q * inner))
            crown(F, a, b, B, -0.5, [a + 0.5, b - 0.5, q * (h - wa)], 1.5, False, 2.6, (q < 0, q > 0))
            a, b = sorted((q * (h - 1.0), q * inner))
            bar(white, F, a - 0.15 * (q < 0), b + 0.15 * (q > 0), C - 0.9, C + 0.4, -1.5, -0.85)
            s = q * (h - wa / 2)                               # a balcony of terracotta six floors down
            bar(white, F, s - 2.0, s + 2.0, 50.1, 51.2, 0, 0.75)
            for e in (-1.6, 0, 1.6):
                bar(white, F, s + e - 0.2, s + e + 0.2, 49.4, 50.1, 0, 0.5)

    hastings, burrard = edge((X0, Z2), (X0, Z0)), edge((X2, Z2), (X0, Z2))
    front(hastings, 22.5, -0.15)
    front(burrard, BASE, -0.15)

    # Toward the harbour: five plain columns, then the steps.
    F = edge((X0, Z0), (X1, Z0))
    h = F.long / 2
    cols = [-h + F.long * (i + 0.5) / 5 for i in range(5)]
    for y in rows:
        if y > 12:
            for s in cols:
                window(F, s, y, 0, 1.4)
    for s in cols:
        window(F, s, 67.4, -0.5, 1.4)
        window(F, s, 71.6, -1.0, 1.3, 1.6)
    crown(F, -h, h, A, 0, [-h + 0.5, h - 0.5], 1.1, False, 2.6, (1, 1))
    crown(F, -h + 0.5, h - 0.5, B, -0.5, [-h + 1.0, -2, 2, h - 1.0], 1.4, False, 2.6, (1, 1))
    bar(white, F, -h + 0.85, h - 0.85, C - 0.9, C + 0.4, -1.5, -0.85)
    # The two walls in the crook of its arms.
    F = edge((X1, Z0), (X1, Z1))
    h = F.long / 2
    for y in rows + [67.4]:
        if y > 12:
            for s, d in ((-h + 2.0, 0), (-h + 4.7, 0), (-h + 9.7, -0.4), (-h + 12.4, -0.4)):
                window(F, s, y, d - (0.5 if y > 64 and d == 0 else 0))
    crown(F, -h, -h + wa, A, 0, [-h + 0.5], 1.1, False, 2.6, (1, 0))
    crown(F, -h + 0.5, -h + wa + 2, B, -0.5, [-h + 1], 1.4, False, 2.6, (1, 0))
    bar(white, F, -h + 1, h, C - 0.2, C + 0.4, -0.9, -0.3)
    F = edge((X1, Z1), (X2, Z1))
    for y in rows + [67.4, 71.0]:
        if y > 12:
            for s in (-1.9, 1.4):
                window(F, s, y, 0)
    bar(white, F, -F.long / 2 - 0.4, F.long / 2 - 1.0, C - 0.2, C + 0.4, -0.5, 0.1)
    F = edge((X2, Z1), (X2, Z2))                               # over the wing
    h = F.long / 2
    for y in rows + [67.4, 71.0]:
        if y > 43:
            up = y > 64
            for s in (h - wa / 2 - 1.0, h - wa / 2 + 1.0):
                window(F, s, y, (-1.0 if y > 70 else -0.5) if up else 0)
            window(F, h - wa - wb / 2, y, -1.0 if y > 70 else -0.5)
            for s in (-h + 1.6, -h + 4.3):
                window(F, s, y, -1.0)
    crown(F, h - wa, h, A, 0, [h - wa + 0.5, h - wa / 2, h - 0.5], wrap=(0, 1))
    crown(F, h - wa - wb, h - 0.5, B, -0.5, [h - wa - wb + 0.5, h - wa, h - 1], 1.5, False, 2.6, (0, 1))
    bar(white, F, -h, h - wa - wb, C - 1.6, C + 1.3, -1.6, -0.82)
    ribbon(F, -h + 0.1, h - wa - wb - 0.1, C - 0.9, C + 0.8, -0.8)

    # Up top: a brick storey, the lantern of arched openings, the copper cap and its white stack.
    ring = rect(-7.3, 12.2, -8.6, 9.0)
    mass(brick, ring, C - 0.3, 77.0, True, 0.2)
    ring2 = rect(-7.0, 7.2, -8.3, 8.7)
    mass(brick, ring2, 77.0, 79.4, True, 0.1)
    for r, y, q in ((ring, 77.0, 1.0), (ring2, 79.4, 0.9)):
        for a, b in zip(r, r[1:] + r[:1]):
            F = edge(a, b)
            h = F.long / 2
            bar(white, F, -h - 0.15, h + 0.15, y - q, y + 0.35, -0.4, 0.15)
    LX0, LX1, LZ0, LZ1, EAVE = -4.8, 4.9, -6.1, 6.1, 84.8
    ring = rect(LX0, LX1, LZ0, LZ1)
    mass(brick, ring, 79.2, EAVE)
    for a, b in zip(ring, ring[1:] + ring[:1]):
        F = edge(a, b)
        h = F.long / 2
        bar(white, F, -h - 0.2, h + 0.2, 82.3, EAVE, -0.3, 0.2)
        ribbon(F, -h, h, 82.7, 84.4, 0.22)
        bar(white, F, -h - 0.12, h + 0.12, 79.4, 80.2, -0.3, 0.12)
        n = 3 if h > 5 else 2
        for i in range(n):
            s = (i - (n - 1) / 2) * 2.5
            pts = [(-0.62, 80.2), (0.62, 80.2), (0.62, 81.7), (0.3, 82.25), (-0.3, 82.25), (-0.62, 81.7)]
            k.poly(dark, *[F(s + p, y, 0.2) for p, y in reversed(pts)])
        for i in range(n + 1):
            drip(F, (i - n / 2) * 2.5, 82.4, 0, 0.9, 1.5, 0.16)
    e = 0.35
    base = rect(LX0 - e, LX1 + e, LZ0 - e, LZ1 + e)
    k.box(dark, (LX1 - LX0 + 2 * e, 0.22, LZ1 - LZ0 + 2 * e), (0.05, EAVE, 0))
    tip = rect(-0.95, 1.05, -1.0, 1.0)
    for i in range(4):
        a, b, c, d = base[i], base[(i + 1) % 4], tip[(i + 1) % 4], tip[i]
        green.poly((b[0], EAVE + 0.2, b[1]), (a[0], EAVE + 0.2, a[1]), (d[0], 92.6, d[1]), (c[0], 92.6, c[1]))
        k.pipe(dark, [(a[0], EAVE + 0.25, a[1]), (d[0], 92.6, d[1])], 0.07, 4)
    mass(white, rect(-0.95, 1.05, -1.0, 1.0), 91.6, 95.2, False)
    for a, b in zip(tip, tip[1:] + tip[:1]):
        F = edge(a, b)
        for s in (-0.6, 0, 0.6):
            bar(white, F, s - 0.15, s + 0.15, 91.0, 95.0, 0, 0.12)
    k.turned(dark, [(0.0, 95.1), (1.35, 95.1), (1.45, 95.35), (1.45, 95.8), (1.1, 95.8), (0.0, 95.5)], 16, (0.05, 0, 0))

    # The wing down Burrard, eleven floors.
    W1, WZ0, WZ1, WT = 35.7, Z1, 15.9, 41.6
    wing = [(X2 - 1, WZ0), (32.5, WZ0), (W1, 6.0), (W1, WZ1), (X2 - 1, WZ1)]
    mass(brick, wing, 11.0, WT, [[0, 1, 2], [0, 2, 3], [0, 3, 4]], 0.3)
    for a, b, cols in ((wing[0], wing[1], 6), (wing[1], wing[2], 2), (wing[2], wing[3], 3), (wing[3], wing[4], 7)):
        F = edge(a, b)
        h = F.long / 2
        for i in range(cols):
            for j in range(9):
                y = WT - 3.0 - 3.45 * j
                if y > (BASE + 1.2 if cols == 7 else 12):
                    window(F, -h + F.long * (i + 0.5) / cols, y, 0, 1.45)
        bar(white, F, -h - 0.1, h + 0.1, WT - 0.7, WT + 0.45, -0.4, 0.14)
        for s in (-h + 0.4, h - 0.4):
            drip(F, s, WT - 0.7, 0, 0.8, 2.4, 0.14)

    # The stone podium: one straight wall along the harbour side, low behind it.
    P = [(-7.4, -19.2), (18.6, -28.9), (32.5, -0.5), (X1 - 1, -0.5), (X1 - 1, Z0 + 1), (-7.4, Z0 + 1)]
    mass(pale, P, FOOT, 10.8, [[0, 1, 4, 5], [1, 2, 3, 4]], 0.8)
    F = edge(P[1], P[2])
    h = F.long / 2
    bar(pale, F, -h, h, 10.3, 10.9, 0, 0.35)
    bar(pale, F, -h, h, 1.9, 2.3, 0, 0.2)
    for i in range(9):
        s = -h + 2.2 + (F.long - 4.0) * i / 8
        if i < 5:
            tall(F, s, 3.1, 8.6, 0, 1.75)
        else:
            window(F, s, 7.6, 0, 1.5, 2.0)
            window(F, s, 4.4, 0, 1.5, 2.2)
        window(F, s, 0.7, 0, 1.5, 1.6)
    F = edge(P[0], P[1])
    for i in range(6):
        tall(F, -F.long / 2 + F.long * (i + 0.5) / 6, 3.1, 8.6, 0, 1.75)
    bar(pale, F, -F.long / 2, F.long / 2, 10.3, 10.9, 0, 0.35)
    Q = [(32.0, -1.5), (40.7, 16.3), (32.0, 16.3)]
    mass(pale, Q, FOOT, 10.8, [[0, 1, 2]], 0.6)
    F = edge(Q[0], Q[1])
    h = F.long / 2
    bar(pale, F, -h, h, 10.3, 10.9, 0, 0.35)
    arc = [(3.0 * math.cos(math.pi * i / 14), 5.0 + 3.0 * math.sin(math.pi * i / 14)) for i in range(15)]
    pts = [(-3.0, 0.4)] + arc[::-1] + [(3.0, 0.4)]
    i = len(pane.pts)                                          # a great arched window
    pane.pts += [F(s, y, 0.04) for s, y in pts]
    pane.at += [((s + 3) / 6, 0.001 + 0.64 * y / 8.4) for s, y in pts]
    pane.faces.append(tuple(range(i, i + len(pts))))
    big = [(3.55 * math.cos(math.pi * i / 14), 5.0 + 3.55 * math.sin(math.pi * i / 14)) for i in range(15)]
    for p, q, r, t in zip(arc, arc[1:], big[1:], big):
        white.poly(F(*t, 0.12), F(*r, 0.12), F(*q, 0.12), F(*p, 0.12))
        white.poly(F(*t, 0.0), F(*r, 0.0), F(*r, 0.12), F(*t, 0.12))
    for s in (-3.28, 3.28):
        bar(white, F, s - 0.28, s + 0.28, -1, 5.0, 0, 0.12)
    # The wall's low part on Hastings Street, five floors of stone under a frieze.
    R = [(-24.5, -12.8), (-13.0, -16.9), (-13.0, 15.0), (-15.6, 15.0)]
    mass(pale, R, FOOT, 22.0, True, 0.6)
    F = edge(R[3], R[0])
    h = F.long / 2
    bar(white, F, -h, h, 19.6, 22.2, -0.3, 0.16)
    ribbon(F, -h, h, 19.8, 21.6, 0.18)
    bar(white, F, -h, h, 21.8, 22.3, 0, 0.35)
    for i in range(8):
        s = -h + F.long * (i + 0.5) / 8
        tall(F, s, 4.2, 9.4, 0, 2.1)
        tall(F, s, 11.2, 18.6, 0, 1.9)
        bar(pale, F, s + 1.45, s + 2.05, FOOT, 19.6, 0, 0.3, False)
    F = edge(R[0], R[1])
    for i in range(3):
        tall(F, -F.long / 2 + F.long * (i + 0.5) / 3, 11.2, 18.6, 0, 1.9)

    # Burrard Street: a stone foot the length of tower and wing, sea creatures along its band, and the great door.
    F = edge((W1 + 1.0, WZ1 + 0.02), (X0 - 0.2, WZ1 + 0.02))
    h = F.long / 2
    where = lambda x: (W1 + 1.0 + X0 - 0.2) / 2 - x            # s of a place along the street  # noqa: E731
    bar(pale, F, -h, h, FOOT, BASE, -1.6, 0.25)
    bar(white, F, -h, h, BASE - 2.4, BASE, 0, 0.36)
    ribbon(F, -h, h, BASE - 2.1, BASE - 0.5, 0.38)
    bar(white, F, -h, h, BASE - 0.35, BASE + 0.1, 0, 0.55)
    for x in (-11.6, -8.6, 7.6, 10.6, 14.6, 17.6, 20.6, 23.6, 26.6, 29.6, 32.6):
        if abs(x + 0.2) > 6:
            tall(F, where(x), 3.4, 10.6, 0.25, 2.1)
            for q in (-1.25, 1.25):
                bar(white, F, where(x) + q - 0.16, where(x) + q + 0.16, 2.6, 11.2, 0.25, 0.42, False)
    s = where(-0.2)
    for i, (w, d, y1) in enumerate(((5.2, 0.9, 13.6), (4.6, 1.2, 12.9))):                       # it stands out in steps
        bar(white, F, s - w, s + w, 2.4, y1, 0, d - 0.35 if i == 0 else d - 0.2)
    cy, r, o = 9.0, 2.95, 1.03
    fan = [(r * math.cos(math.pi * i / 16), cy + r * math.sin(math.pi * i / 16)) for i in range(17)]
    pts = [(-r, 2.9)] + fan[::-1] + [(r, 2.9)]
    i = len(gate.pts)
    gate.pts += [F(s + a, y, o) for a, y in pts]
    gate.at += [(0.5 + a / 6.4, 1 - (cy + 3.0 - y) / 9.2 if y <= cy + 3 else 1.0) for a, y in pts]
    gate.faces.append(tuple(range(i, i + len(pts))))
    for j, (r0, r1, d) in enumerate(((2.95, 3.3, 1.18), (3.3, 3.7, 1.36))):
        ring0 = [(r0 * math.cos(math.pi * i / 16), cy + r0 * math.sin(math.pi * i / 16)) for i in range(17)]
        ring1 = [(r1 * math.cos(math.pi * i / 16), cy + r1 * math.sin(math.pi * i / 16)) for i in range(17)]
        for p, q, u, t in zip(ring0, ring0[1:], ring1[1:], ring1):
            white.poly(F(s + t[0], t[1], d), F(s + u[0], u[1], d), F(s + q[0], q[1], d), F(s + p[0], p[1], d))
            white.poly(F(s + q[0], q[1], d), F(s + q[0], q[1], d - 0.18), F(s + p[0], p[1], d - 0.18), F(s + p[0], p[1], d))
            white.poly(F(s + t[0], t[1], o - 0.05), F(s + u[0], u[1], o - 0.05), F(s + u[0], u[1], d), F(s + t[0], t[1], d))
        for q in (-1, 1):
            a, b = sorted((q * r0, q * r1))
            bar(white, F, s + a, s + b, 2.4, cy, o - 0.05, d)

    skins = [skin.solid("mar" + str(i)) for i, skin in enumerate((brick, white, pale, flower, pane, gate, green, top))]
    o = join(skins + [k.node(name + "-kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 9.0, 0.55, 14, False)
    return o


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (4, 44, 0), 105, ((250, 8), (330, 12), (60, 14), (150, 20)), 700)

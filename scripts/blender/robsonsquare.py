"""Robson Square, Vancouver, for City Drive: the garden terraces that step down from the Law Courts over the offices beneath, their pools and trees,
the walks over Smithe Street, and the sunken plaza with its glass dome over the rink.
  python robsonsquare.py OUT robson-square [preview]    ( the Law Courts' own axes and middle: x north-east to Robson Street, -z out to Hornby Street, z to Howe Street; y 0 Howe Street's ground )
Its levels are the public lidar's, its dome's place OpenStreetMap's; its look is from photos looked at only. The offices under the terraces are partly guessed."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from mathutils import Matrix  # noqa: E402
from angkor import Painted  # noqa: E402
from brickwork import bar, edge, mass as massed, rect, sheet  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402

BASE, PIT, STREET = -1.6, -3.3, 0.95                           # the ground under it, the sunken plaza, the pavement round that
P0, P1, Q0, Q1 = 211.0, 238.0, -1.5, 25.0                      # the plaza's floor
DX, DZ, DR = 229.5, 12.6, 9.6                                  # the dome
MIDDLE = 156.0


def build(name):
    k = Painted()
    rnd = np.random.default_rng(59)

    def cast():
        """Concrete cast between boards, as the Law Courts'."""
        c = np.ones((256, 256, 3)) * rgb(0xcdc4b4)
        c *= (1 + 0.09 * noise((256, 256), 35, 35, rnd) + 0.05 * noise((256, 256), 3, 3, rnd) + 0.07 * noise((256, 256), 95, 4, rnd))[..., None]
        c[:, ::64] *= 0.74
        c[:, 1::64] *= 0.9
        c[0:2] *= 0.76
        c[128:130] *= 0.8
        for y in (32, 96, 160, 224):
            for x in range(16, 256, 32):
                c[y - 2:y + 1, x - 2:x + 1] *= 0.62
        return np.clip(c, 0, 1)

    def leaves(colour, name_):
        a, b, c = noise((128, 128), 6, 6, rnd), noise((128, 128), 2, 2, rnd), noise((128, 128), 40, 40, rnd)
        return Skin(picture(name_, np.clip(np.ones((128, 128, 3)) * rgb(colour) * (1 + 0.5 * a + 0.35 * b + 0.2 * c)[..., None], 0, 1), 0.95), 1.9)

    def offices():
        """The offices and shops under the terraces: tall dark panes in thin frames, a lamp here and there."""
        y, x = np.mgrid[0:256, 0:512]
        g = rgb(0x2a3638) + (rgb(0x64787a) - rgb(0x2a3638)) * (y / 256)[..., None]
        for i in range(8):
            g[:, i * 64:(i + 1) * 64] *= rnd.uniform(0.72, 1.3)
        for i in range(22):
            px, py = int(rnd.integers(8, 490)), int(rnd.integers(24, 70))
            g[py:py + 5, px:px + 14] = rgb(0xffe6ae)
        g[(x % 64 < 5) | (y < 7) | (y > 248)] = rgb(0x3a3833)
        return Skin(picture("rsq_offices", np.clip(g, 0, 1), 0.3), 1.0)

    def paving():
        """The plaza's pavers: long pale bands with dark joints, square within square."""
        y, x = np.mgrid[0:256, 0:256]
        g = np.ones((256, 256, 3)) * rgb(0xb3a795) * (1 + 0.08 * noise((256, 256), 30, 30, rnd) + 0.06 * noise((256, 256), 4, 4, rnd))[..., None]
        ring = np.maximum(np.abs(x - 128), np.abs(y - 128))
        g[ring % 16 < 2] *= 0.66
        g[(ring // 16) % 3 == 1] *= 0.88
        g[((x + y) % 23 < 1)] *= 0.9
        return Skin(picture("rsq_paving", np.clip(g, 0, 1), 0.9), 9.0)

    def glass():
        y, x = np.mgrid[0:256, 0:256]
        g = np.ones((256, 256, 3)) * rgb(0x9fb4b2) * (1 + 0.16 * noise((256, 256), 50, 50, rnd))[..., None]
        for i in range(4):
            for j in range(4):
                g[i * 64:i * 64 + 64, j * 64:j * 64 + 64] *= rnd.uniform(0.82, 1.15)
        return Skin(picture("rsq_glass", np.clip(g, 0, 1), 0.15), 5.0)

    stone, leaf, ivy, room, pave, pane = Skin(picture("rsq_cast", cast(), 0.92), 6.0), leaves(0x55732f, "rsq_leaf"), leaves(0x6d8a3c, "rsq_ivy"), offices(), paving(), glass()
    lawn = leaves(0x5e8a3a, "rsq_lawn")
    deck = Skin(picture("rsq_deck", np.clip(np.ones((128, 128, 3)) * rgb(0xa99f90) * (1 + 0.1 * noise((128, 128), 19, 19, rnd))[..., None], 0, 1), 0.95), 6.0)
    pool = Skin(picture("rsq_pool", np.clip(np.ones((128, 128, 3)) * rgb(0x4f7f86) * (1 + 0.22 * noise((128, 128), 24, 9, rnd))[..., None], 0, 1), 0.12), 9.0)
    fall = Skin(picture("rsq_fall", np.clip(np.ones((128, 128, 3)) * rgb(0xbfd2d3) * (1 + 0.3 * noise((128, 128), 60, 3, rnd))[..., None], 0, 1), 0.25), 4.0)
    steel, dark, bark = mat("rsq_steel", 0xc9cdca, 0.4), mat("rsq_dark", 0x3d342c, 0.6), mat("rsq_bark", 0x5b4a3a, 0.95)
    blue, purple, red, ice, white = mat("rsq_blue", 0x2d4aa0, 0.5), mat("rsq_purple", 0x6a3f8f, 0.85), mat("rsq_red", 0xb03040, 0.85), mat("rsq_ice", 0xc4d3d8, 0.25), mat("rsq_white", 0xe9e7e0, 0.6)
    canopy = mat("rsq_canopy", 0x8a7a62, 0.6)

    def hang(F, s0, s1, y, skin=None, deep=1.3):
        """A planter's greenery: a rough hedge along a wall's top that spills over to a ragged edge."""
        skin = skin or (leaf if rnd.random() < 0.55 else ivy)
        n = max(2, round((s1 - s0) / 2.7))
        rows, long = [], rnd.uniform(0.4, 1.0)
        for i in range(n + 1):
            s = s0 + (s1 - s0) * i / n
            long = float(np.clip(long + rnd.uniform(-0.35, 0.35), 0.15, 1.0))
            end = 0.25 if i in (0, n) else 1.0
            up, out = (0.4 + rnd.uniform(0, 0.6)) * end, (0.3 + rnd.uniform(0, 0.35)) * end
            rows.append([F(s, y - 0.1, -1.9), F(s, y + up * 0.9, -1.4), F(s, y + up, -0.4), F(s, y + 0.25 * end, out), F(s, y - deep * long * 0.6, out + 0.06), F(s, y - deep * long, 0.05)])
        for a, b in zip(rows, rows[1:]):
            for j in range(5):
                skin.poly(a[j], a[j + 1], b[j + 1], b[j])

    def clump(skin, x, y, z, r, tall=0.8, n=7, m=4):
        """A ragged ball of leaves."""
        turn = rnd.uniform(0, 1)
        g = [[None] * n for _ in range(m + 1)]
        for j in range(m + 1):
            t = math.pi * j / m
            for i in range(n):
                q = r * (rnd.uniform(0.72, 1.25) if 0 < j < m else 1)
                a = math.tau * (i + turn + 0.5 * (j % 2)) / n
                g[j][i] = (x + q * math.sin(t) * math.cos(a), y - q * tall * math.cos(t), z + q * math.sin(t) * math.sin(a))
        for j in range(m):
            for i in range(n):
                a, b, c, d = g[j][i], g[j + 1][i], g[j + 1][(i + 1) % n], g[j][(i + 1) % n]
                if j < m - 1:
                    skin.poly(a, b, c)
                if j:
                    skin.poly(a, c, d)

    def tree(x, z, y, tall=6.0):
        skin = leaf if rnd.random() < 0.6 else ivy
        k.pipe(bark, [(x, y - 0.3, z), (x + rnd.uniform(-0.3, 0.3), y + tall * 0.55, z + rnd.uniform(-0.3, 0.3))], 0.16, 5, 0.09)
        r = tall * 0.3
        clump(skin, x, y + tall * 0.8, z, r * 0.85)
        turn = rnd.uniform(0, 6)
        for i in range(3):
            a = turn + math.tau * i / 3
            clump(skin, x + math.cos(a) * r * 0.75, y + tall * rnd.uniform(0.52, 0.72), z + math.sin(a) * r * 0.75, r * rnd.uniform(0.62, 0.88), 0.85, 6, 3)

    def rail(pts, y=0.0):
        k.pipe(steel, [(a, b + y + 1.05, c) for a, b, c in pts], 0.045, 4)
        k.pipe(steel, [(a, b + y + 0.55, c) for a, b, c in pts], 0.03, 3)
        for (a, b, c), (d, e, f) in zip(pts, pts[1:]):
            n = max(1, round(math.hypot(d - a, f - c) / 2.4))
            for i in range(n + 1):
                t = i / n
                p = (a + (d - a) * t, b + (e - b) * t + y, c + (f - c) * t)
                k.pipe(steel, [p, (p[0], p[1] + 1.05, p[2])], 0.035, 4)

    def terrace(x0, x1, z0, z1, y, rooms="", low=0.3, green="nesw", y0=BASE, top=None, deep=1.3):
        """A terrace: concrete, a deep band at its edge, dark offices set under that, a hedge spilling over."""
        ring = rect(x0, x1, z0, z1)
        massed(stone, ring, y0, y, True, 0.4, top or deck)
        for tag, (a, b) in zip("nesw", zip(ring, ring[1:] + ring[:1])):   # n: Hornby, e: Robson, s: Howe, w: Smithe
            F = edge(a, b)
            h = F.long / 2
            if tag in rooms:
                bar(stone, F, -h - 0.1, h + 0.1, y - 1.3, y, 0, 0.7)
                u = float(rnd.random())
                sheet(room, F, -h + 0.5, h - 0.5, low, y - 1.3, 0.04, u, u + (2 * h - 1) / 13, 0, 1)
                for i in range(max(2, round(F.long / 8.5)) + 1):
                    s = -h + 0.3 + (F.long - 0.6) * i / max(2, round(F.long / 8.5))
                    bar(stone, F, s - 0.3, s + 0.3, y0, y - 1.3, 0, 0.45, False)
            if tag in green:
                hang(F, -h + 0.2, h - 0.2, y, deep=deep)

    # ---- the terraces: over Smithe Street's side low, up to the pools and the gardens, and down again toward Robson Street
    terrace(101.0, 108.0, -36.0, -10.6, 5.2, "nw", 0.9, "nw")
    terrace(104.0, 128.0, 9.6, 25.0, 5.2, "sw", 0.2, "sw")
    terrace(108.0, 163.0, -33.0, -10.6, 9.4, "nw", 5.4, "nw")
    terrace(112.0, 160.0, -37.4, -33.03, 5.0, "ns", 1.3, "n")
    terrace(128.03, 189.0, 9.6, 25.0, 5.3, "s", 0.3, "s")
    terrace(134.0, 165.0, 9.6, 17.0, 9.0, "se", 5.6, "se", 5.0)
    terrace(163.03, 186.0, -34.0, 9.57, 5.3, "ne", 1.4, "n")
    terrace(186.03, 226.0, -37.0, -19.0, 5.2, "nes", 1.6, "nes", top=lawn)
    # (Boxes for plants along Howe Street, before the offices.)
    for x0, x1 in ((106, 122), (126, 146), (150, 168), (171, 188)):
        terrace(x0, x1, 26.6, 29.4, 1.3, green="sn", deep=0.9)
        for i in range(3):
            tree(x0 + 3 + i * (x1 - x0 - 6) / 2, 28.0, 1.2, rnd.uniform(5.5, 7.5))

    # ---- the three pools, each spilling into the next, toward Smithe Street
    for x0, x1, y in ((108.0, 119.5, 6.9), (119.53, 131.5, 7.9), (131.53, 163.0, 9.2)):
        massed(stone, rect(x0, x1, -10.57, 1.6), BASE, y, True, 0.32, pool)
        F = edge((x0, 1.6), (x0, -10.57))
        fall.poly(F(5.4, y - (1.2 if x0 > 109 else 3.2), 0.12), F(-5.4, y - (1.2 if x0 > 109 else 3.2), 0.12), F(-5.4, y + 0.02, 0.1), F(5.4, y + 0.02, 0.1))
        fall.poly(F(5.4, y + 0.02, 0.1), F(-5.4, y + 0.02, 0.1), F(-5.4, y + 0.02, -0.5), F(5.4, y + 0.02, -0.5))
    for x, z in ((140, -7), (147, -2.4), (155, -7.2)):         # its islands
        k.turned(bark, [(1.7, 8.8), (1.7, 9.45), (0, 9.5)], 10, (x, 0, z))
        tree(x, z, 9.4, 5.0)

    # ---- the long walk at the top, from the Law Courts over the street, and its twin with a roof garden; the lower one by Hornby Street
    def over(x0, x1, z0, z1, y, posts, thick=1.7):
        ring = rect(x0, x1, z0, z1)
        massed(stone, ring, y - thick, y, True, 0.75, deck)
        stone.poly(*[(x, y - thick, z) for x, z in ring])
        for a, b in ((ring[0], ring[1]), (ring[2], ring[3])):
            F = edge(a, b)
            hang(F, -F.long / 2 + 0.3, F.long / 2 - 0.3, y + 0.05, deep=1.5)
        for x in posts:
            for z in (z0 + 0.9, z1 - 2.1):
                k_ = rect(x - 0.6, x + 0.6, z, z + 1.2)
                massed(stone, k_, BASE, y - thick, False)

    over(66.5, 166.0, 1.65, 9.55, 13.9, (72.5, 96.5, 104.0))
    over(66.5, 108.0, -18.8, -11.2, 13.9, (72.5, 96.5))
    over(66.5, 108.0, -29.8, -23.4, 9.4, (72.5, 96.5), 1.4)
    massed(stone, rect(108.03, 124.0, -18.8, -10.6), 9.0, 13.9, True, 0.6, deck)
    F = edge((124.0, -18.8), (124.0, -10.6))
    sheet(room, F, -3.6, 3.6, 9.5, 12.7, 0.04, 0.1, 0.4, 0, 1)
    F = edge((166.0, 9.55), (108.0, 9.55))                      # rooms under the long walk, over the pools and the gardens
    massed(stone, rect(108.0, 165.6, 2.4, 9.0), BASE, 12.3, False)
    F = edge((108.0, 2.4), (165.6, 2.4))
    sheet(room, F, -28.4, 28.4, 9.3, 12.1, 0.04, 0, 4.4, 0, 1)
    F = edge((165.6, 9.0), (108.0, 9.0))
    sheet(room, F, -28.4, 28.4, 9.3, 12.1, 0.04, 0, 4.4, 0, 1)
    F = edge((165.6, 2.4), (165.6, 9.0))
    sheet(room, F, -2.9, 2.9, 5.6, 12.1, 0.04, 0.2, 0.45, 0, 1)
    for x in range(74, 162, 11):
        tree(x + rnd.uniform(-1, 1), 5.6, 13.7, rnd.uniform(3.2, 4.4))
    for x in (76, 88, 100):
        tree(x, -15, 13.7, rnd.uniform(3.2, 4.2))

    # ---- the gardens: trees in beds with clipped edges
    for x0, x1, z0, z1, y, n, tall in ((129, 146, -31, -14, 9.3, 7, 8.5), (149, 161, -31, -14, 9.3, 4, 8), (110, 122, -31.5, -21, 9.3, 3, 6), (107, 126, 12, 23, 5.1, 5, 5.5), (168, 186, 12, 23, 5.2, 4, 5.5),
                                       (165, 183, -32, -23, 5.2, 4, 7), (188, 224, -35.5, -21.5, 5.1, 9, 8), (138, 162, 18.5, 23.5, 5.2, 4, 5), (166, 174, -19, -9, 5.2, 2, 8), (103, 107, -34, -14, 5.1, 3, 5)):
        massed(stone, rect(x0, x1, z0, z1), y - 0.4, y + 0.55, True, 0.12, lawn)
        for i in range(n):
            u, v = (i + 0.5) / n, (i * 0.618 + 0.3) % 1
            tree(x0 + 1.5 + u * (x1 - x0 - 3), z0 + 1.5 + v * (z1 - z0 - 3), y + 0.4, tall * rnd.uniform(0.8, 1.15))

    # ---- the way down to Robson Street's side: broad steps with a ramp winding through them
    n = 26
    for i in range(n):
        xa, y = 186.03 + i * 0.36, 5.3 - (i + 1) * (5.3 - STREET) / (n + 1)
        for za, zb in ((-18.97, 9.0),):
            deck.poly((xa, y, za), (xa, y, zb), (xa + 0.36, y, zb), (xa + 0.36, y, za))
            stone.poly((xa, y, zb), (xa, y, za), (xa, y + 0.16, za), (xa, y + 0.16, zb))
    massed(stone, rect(186.03, 195.6, 8.6, 9.57), BASE, 5.6, True, 0.0, stone)
    ramp = [(187.0, -18.0), (194.6, -9.5), (187.0, -1.0), (194.6, 7.5)]
    for (xa, za), (xb, zb) in zip(ramp, ramp[1:]):
        F = edge((xa, za), (xb, zb))
        h = F.long / 2
        lift = lambda x: 5.3 - (x - 186.03) / 9.36 * (5.3 - STREET) + 0.12  # noqa: E731
        for d0, d1 in ((-0.9, 0.9),):
            deck.poly(F(h, lift(xb), d0), F(-h, lift(xa), d0), F(-h, lift(xa), d1), F(h, lift(xb), d1))
        rail([F(-h, lift(xa) - 0.1, 0.9), F(h, lift(xb) - 0.1, 0.9)])

    # ---- the pavement round the sunken plaza, its walls, the steps down into it
    y = STREET
    for x0, x1, z0, z1 in ((195.4, 204.0, -18.97, 34.0), (204.0, 246.2, -18.97, Q0 - 3.0), (204.0, 246.2, Q1 + 2.0, 34.0), (P1, 246.2, Q0 - 3.0, Q1 + 2.0)):
        deck.poly((x0, y, z0), (x0, y, z1), (x1, y, z1), (x1, y, z0))
    around = rect(195.4, 246.2, -18.97, 34.0)
    for a, b in zip(around, around[1:] + around[:1]):
        F = edge(a, b)
        stone.poly(F(F.long / 2, y - 1.6), F(-F.long / 2, y - 1.6), F(-F.long / 2, y), F(F.long / 2, y))
    pave.poly((204.0, PIT, Q0), (204.0, PIT, Q1), (P1, PIT, Q1), (P1, PIT, Q0))
    n = 24
    for i in range(n):                                         # the broad steps, some of them seats
        xa, wide = 204.0 + i * 0.36, 0.36
        ya = STREET - (i + 1) * (STREET - PIT) / (n + 1)
        deck.poly((xa, ya, Q0), (xa, ya, Q1), (xa + wide, ya, Q1), (xa + wide, ya, Q0))
        stone.poly((xa, ya, Q1), (xa, ya, Q0), (xa, ya + 0.182, Q0), (xa, ya + 0.182, Q1))
    for z in (3.2, 9.0, 15.0, 20.8):
        rail([(204.2, STREET - 0.1, z), (212.6, PIT, z)])
    for side, (a, b) in enumerate((((P1, Q0), (204.0, Q0)), ((P1, Q1), (P1, Q0)), ((204.0, Q1), (P1, Q1)))):
        F = edge(a, b)                                         # walls that face in: shops under a deep beam, a hedge over it
        h = F.long / 2
        lo, hi = (-h, h) if side == 1 else ((-h, h - 8.6) if side == 0 else (-h + 8.6, h))
        stone.poly(F(h, PIT), F(-h, PIT), F(-h, y), F(h, y))
        sheet(room, F, lo + 0.3, hi - 0.3, PIT + 0.05, y - 1.35, 0.05, 0.13 * side, 0.13 * side + (hi - lo) / 11, 0, 1)
        bar(stone, F, lo, hi, y - 1.35, y + 0.75, 0, 0.5)
        for i in range(6):
            s = lo + 0.4 + (hi - lo - 0.8) * i / 5
            bar(stone, F, s - 0.3, s + 0.3, PIT, y - 1.35, 0, 0.45, False)
    for z0, z1, back in ((Q0 - 3.0, Q0, 1), (Q1, Q1 + 2.0, -1)):
        massed(stone, rect(204.0, P1, z0, z1), y - 0.4, y + 0.75, True, 0.15, lawn)
        F = edge((P1, Q0), (212.0, Q0)) if back > 0 else edge((212.0, Q1), (P1, Q1))
        hang(F, -F.long / 2 + 0.5, F.long / 2 - 0.5, y + 0.75, deep=0.8)

    # ---- the dome over the rink: a low net of steel and glass on blue posts, a broad steel rim
    rise, lip = 3.1, 1.5
    R = (DR * DR + rise * rise) / (2 * rise)
    top = lambda r: lip + rise - (R - math.sqrt(R * R - r * r))  # noqa: E731
    rings = [(0.0, 1), (DR * 0.27, 6), (DR * 0.52, 12), (DR * 0.77, 18), (DR, 24)]
    net = [[(DX + r * math.cos(math.tau * (i + 0.5 * (j % 2)) / n_), top(r), DZ + r * math.sin(math.tau * (i + 0.5 * (j % 2)) / n_)) for i in range(n_)] for j, (r, n_) in enumerate(rings)]
    ties = set()

    def face(a, b, c):
        (pa, pb, pc) = (net[j][i % len(net[j])] for j, i in (a, b, c))
        turn = (pb[2] - pa[2]) * (pc[0] - pa[0]) - (pb[0] - pa[0]) * (pc[2] - pa[2])
        pane.poly(*((pa, pb, pc) if turn > 0 else (pa, pc, pb)))
        low = [(x, y_ - 0.06, z) for x, y_, z in (pa, pb, pc)]
        pane.poly(*(low[::-1] if turn > 0 else (low[0], low[1], low[2])))
        for p, q in ((pa, pb), (pb, pc), (pc, pa)):
            ties.add(tuple(sorted((p, q))))

    for j in range(1, len(net)):
        m, o = len(net[j]), len(net[j - 1])
        if o == 1:
            for i in range(m):
                face((0, 0), (1, i), (1, i + 1))
            continue
        a = b = 0
        ang = lambda j_, i: (i + 0.5 * (j_ % 2)) / len(net[j_])  # noqa: E731
        while a < m or b < o:                                  # zip the two rings together
            if b >= o or (a < m and ang(j, a + 1) <= ang(j - 1, b + 1)):
                face((j, a), (j, a + 1), (j - 1, b))
                a += 1
            else:
                face((j, a), (j - 1, b), (j - 1, b + 1))
                b += 1
    for p, q in sorted(ties):
        k.pipe(steel, [(p[0], p[1] + 0.03, p[2]), (q[0], q[1] + 0.03, q[2])], 0.075, 4, None, False)
    k.turned(steel, [(DR - 0.2, lip - 0.35), (DR + 0.75, lip - 0.3), (DR + 0.85, lip - 0.02), (DR + 0.6, lip + 0.18), (DR - 0.2, lip + 0.12)], 40, (DX, 0, DZ))
    for i in range(10):
        a = math.tau * (i + 0.5) / 10
        if DX + DR * math.cos(a) < P1 - 0.4:
            k.pipe(blue, [(DX + (DR - 0.4) * math.cos(a), PIT, DZ + (DR - 0.4) * math.sin(a)), (DX + (DR - 0.4) * math.cos(a), lip - 0.2, DZ + (DR - 0.4) * math.sin(a))], 0.2, 8)
    k.turned(ice, [(8.2, PIT), (8.2, PIT + 0.1), (0, PIT + 0.11)], 36, (DX, 0, DZ))
    k.turned(white, [(8.45, PIT), (8.45, PIT + 0.45), (8.2, PIT + 0.45), (8.2, PIT + 0.05)], 36, (DX, 0, DZ))
    rail([(DX + 8.33 * math.cos(math.tau * i / 28), PIT + 0.35, DZ + 8.33 * math.sin(math.tau * i / 28)) for i in range(29)], 0)

    # ---- pavilions of arched ribs, on the street and down in the plaza; banners along Robson Street
    def pavilion(x, z, y, long, wide=3.4):
        """An arched roof on posts, its ribs showing, x along."""
        arch = lambda s, t, r: (x + s, y + 2.75 + r * math.sin(t), z - wide / 2 * 1.12 * math.cos(t))  # noqa: E731
        m = max(3, round(long / 1.5))
        T = [math.radians(20 + 14 * i) for i in range(11)]
        for i in range(m + 1):
            s = -long / 2 + long * i / m
            k.pipe(dark, [arch(s, t, 1.1) for t in T], 0.07, 4)
        for t0, t1 in zip(T, T[1:]):
            a, b, c, d = arch(-long / 2, t0, 1.06), arch(long / 2, t0, 1.06), arch(long / 2, t1, 1.06), arch(-long / 2, t1, 1.06)
            k.poly(canopy, d, c, b, a)
            k.poly(canopy, a, b, c, d)
        for s in (-long / 2 + 0.2, 0, long / 2 - 0.2):
            for q in (-1, 1):
                k.pipe(dark, [(x + s, y, z + q * wide / 2 * 0.98), (x + s, y + 3.15, z + q * wide / 2 * 0.98)], 0.09, 5)
        for q in (-1, 1):
            k.pipe(dark, [(x - long / 2, y + 3.12, z + q * wide / 2 * 1.02), (x + long / 2, y + 3.12, z + q * wide / 2 * 1.02)], 0.09, 4)

    pavilion(233.0, 30.4, STREET, 12)
    pavilion(233.0, -11.0, STREET, 12)
    pavilion(216.5, 21.6, PIT, 6.5, 2.8)
    k.ball(white, 0.55, (213.0, PIT + 3.9, 21.6), (0.25, 1, 1), 12, 8)
    for i in range(12):
        z = -13.5 + i * 3.7
        k.pipe(steel, [(243.6, STREET, z), (243.6, STREET + 8.2, z)], 0.07, 5, 0.04)
        m = red if i in (4, 7) else purple
        a, b, c, d = (243.6, STREET + 7.9, z + 0.1), (243.6, STREET + 7.9, z + 1.15), (243.45, STREET + 4.5, z + 1.1), (243.6, STREET + 4.5, z + 0.1)
        k.poly(m, a, b, c, d)
        k.poly(m, d, c, b, a)
    for x, z in ((200.5, 28), (209, 30.6), (218, 30.6), (243.0, 31), (199, -15.5), (208, -14.5), (218, -14.5), (243.0, -15.8)):
        massed(stone, rect(x - 1.1, x + 1.1, z - 1.1, z + 1.1), STREET, STREET + 0.55, True, 0.1, lawn)
        tree(x, z, STREET + 0.4, rnd.uniform(6, 8))
    rail([(P1 + 0.3, STREET, z) for z in np.linspace(Q0, Q1, 5)])

    parts = [s.solid("rsq_" + str(i)) for i, s in enumerate((stone, leaf, ivy, room, pave, pane, lawn, deck, pool, fall))]
    o = join(parts + [k.node(name + "-kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 7, 0.6, 12, False)
    o.data.transform(Matrix.Translation((-MIDDLE, 0, 0)))        # (its own middle, for the game)
    return o


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (0, 4, 0), 85, ((60, 14), (0, 26), (250, 18), (180, 30)), 1200)

"""The Dominion Building for City Drive: Vancouver's first tall building, of 1910, red brick and golden terracotta on a corner that isn't
square, a rounded red mansard over a cornice of arches, and a tall porch with two granite columns on Hastings Street.
  python dominion.py OUT dominion-building [preview]    ( z plus is its Cambie Street front, x minus its Hastings Street one; y 0 the low corner )
Its outline is off OpenStreetMap, its heights off the public lidar; its look is from photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from angkor import Painted  # noqa: E402
from brickwork import arched, bar, edge, mass, sheet  # noqa: E402
from grand import ashlar, bricks, copper  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from marine import frieze  # noqa: E402
from mason import shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402

V = np.array
FOOT, FLAT = -2.5, 47.9
GOLD, RED = 0xcba371, 0xa16757
A, B1, B2, D = (-12.8, -13.4), (-26.4, 10.0), (-25.0, 13.4), (5.6, 13.4)                       # the street fronts, end to end
BACK = [(-3.6, -8.4), (-5.3, -5.4), (3.5, -0.6), (5.3, -3.6), (10.7, -0.7), (12.4, 0.3)]
CURVE = [(42.2, 0.0), (43.4, 0.06), (44.6, 0.28), (45.6, 0.65), (46.5, 1.2), (47.2, 1.95), (47.65, 2.7), (47.9, 3.5)]        # the mansard: height, how far in


def casements():
    """Four brown casements, two lights under two, each with the shade of its reveal; blinds here and there."""
    H, W = 256, 1024
    rnd = np.random.default_rng(21)
    c = np.zeros((H, W, 3))
    y, x = np.mgrid[0:H, 0:256]
    for i in range(4):
        g = rgb(0x6d8290) + (rgb(0x20272c) - rgb(0x6d8290)) * np.clip(y / 240, 0, 1)[..., None] ** 0.6
        g = g * (1 + 0.18 * noise((H, 256), 60, 40, rnd))[..., None]
        for half in (x < 128, x >= 128):
            if rnd.uniform() < 0.55:
                g = np.where((half & (y > (78 if rnd.uniform() < 0.5 else 0)) & (y < rnd.uniform(120, 250)))[..., None], rgb(0xc4c0b4) * rnd.uniform(0.8, 1.0), g)
        wood = (x < 14) | (x > 241) | (np.abs(x - 128) < 9) | (np.abs(y - 78) < 7) | (y < 12) | (y > 240)
        g[wood] = rgb(0x6e4f2e)
        g[(y < 20) | (x < 7)] *= 0.45
        c[:, 256 * i:256 * (i + 1)] = g
    return picture("dom_panes", np.clip(c, 0, 1), 0.26)


def inset(d):
    """The street fronts d metres in, their ends sliding along the walls behind."""
    pts = [D, B2, B1, A]
    ends = (V(BACK[-1]) - V(D), V(BACK[0]) - V(A))
    lines = []
    for a, b in zip(pts, pts[1:]):
        a, b = V(a), V(b)
        t = (b - a) / np.linalg.norm(b - a)
        lines.append((a - V((t[1], -t[0])) * d, t))
    cross = lambda p, t, q, u: p + t * ((q[0] - p[0]) * u[1] - (q[1] - p[1]) * u[0]) / (t[0] * u[1] - t[1] * u[0])  # noqa: E731
    return [cross(*lines[0], V(D), ends[0]), cross(*lines[0], *lines[1]), cross(*lines[1], *lines[2]), cross(*lines[2], V(A), ends[1])]


def build(name):
    k = Painted()
    rnd = np.random.default_rng(15)
    brick = Skin(picture("dom_brick", np.clip(bricks(512, 512, 8, rnd, RED, 0x8c594b), 0, 1), 0.9), 5.0)
    gold = Skin(picture("dom_gold", np.clip(ashlar(512, 512, 50, rnd, GOLD), 0, 1), 0.7), 5.0)
    leaf = Skin(frieze("dom_leaf", 0xc79c5e), 1.0)
    pane = Skin(casements(), 1.0)
    tin = Skin(copper("dom_mansard", 0xac6558, 0x9a5549, 9), 6.4)
    top = Skin(picture("dom_roof", np.clip(np.ones((64, 64, 3)) * rgb(0x8c8982) * (1 + 0.08 * noise((64, 64), 9, 9, rnd))[..., None], 0, 1), 0.95), 9.0)
    clay, red = mat("dom_clay", 0xc2985a, 0.75), mat("dom_red", 0xa35d50, 0.7)
    dark, rock = mat("dom_dark", 0x33261c, 0.8), mat("dom_column", 0x7c5648, 0.4)

    def block(m, F, s0, s1, y0, y1, d0, d1):
        c = [F(s, y, d) for y in (y0, y1) for s, d in ((s0, d0), (s1, d0), (s1, d1), (s0, d1))]
        k.add(m, c, [(0, 1, 2, 3), (7, 6, 5, 4), (4, 5, 1, 0), (5, 6, 2, 1), (6, 7, 3, 2), (7, 4, 0, 3)], 20)

    def window(F, s, y, d, w=2.15, h=2.15):
        i = int(rnd.integers(4))
        sheet(pane, F, s - w / 2, s + w / 2, y - h / 2, y + h / 2, d + 0.03, i / 4 + 0.001, (i + 1) / 4 - 0.001, 0.004, 0.996)

    def carving(F, s, y, d, w=2.3, h=0.85):
        """A golden panel under a window: a mask between scrolls."""
        bar(gold, F, s - w / 2, s + w / 2, y - h / 2, y + h / 2, 0, d)
        k.ball(clay, 0.24, F(s, y, d), (1, 1.15, 1), 7, 5)
        for q in (-1, 1):
            k.ball(clay, 0.2, F(s + q * 0.5, y, d), (1.4, 0.8, 1), 6, 4)
            k.ball(clay, 0.15, F(s + q * 0.86, y, d), (1, 1.2, 1), 6, 4)

    ring = [A] + BACK + [D, B2, B1]
    halves = [[0, 1, 2, 9], [2, 3, 8, 9], [3, 7, 8], [3, 4, 5, 6], [3, 6, 7]]
    mass(brick, ring, FOOT, 42.2, halves, 0.0, top)
    inn = [tuple(p) for p in inset(3.5)]
    high = [inn[3]] + BACK + [inn[0], inn[1], inn[2]]
    mass(brick, high, 42.0, FLAT, halves, 0.0, top)
    # The mansard over the three street fronts, and the walls that close its ends.
    rows = [(y, [tuple(p) for p in inset(d)]) for y, d in CURVE]
    for (y0, a), (y1, b) in zip(rows, rows[1:]):
        for i in range(3):
            tin.poly((a[i + 1][0], y0, a[i + 1][1]), (a[i][0], y0, a[i][1]), (b[i][0], y1, b[i][1]), (b[i + 1][0], y1, b[i + 1][1]))
    for e, flip in ((0, False), (3, True)):
        pts = [(r[e][0], y, r[e][1]) for y, r in rows] + [(rows[-1][1][e][0], 42.2, rows[-1][1][e][1])]
        brick.poly(*(pts[::-1] if flip else pts))
    for e in (1, 2):
        k.pipe(red, [(r[e][0], y, r[e][1]) for y, r in rows], 0.13, 6)

    def front(a, b, n, ground, porch=None, corner=False):
        """A street front of n bays, end to end, ground: how high the street lies along it at its two ends."""
        F = edge(a, b)
        h, w = F.long / 2, F.long / n
        at = [-h + w * (i + 0.5) for i in range(n)]
        # Golden terracotta below and above, brick piers between with golden panels.
        bar(gold, F, -h, h, FOOT, 16.1, -0.4, 0.2)
        bar(gold, F, -h, h, 32.5, 40.0, -0.4, 0.2)
        for i in range(n + 1):
            s = -h + w * i
            u, v = s - (0.72 if i else 0), s + (0.72 if i < n else 0)
            bar(brick, F, u, v, 16.1, 32.5, 0, 0.26, False)
            bar(gold, F, u + 0.2 * (i > 0), v - 0.2 * (i < n), 32.6, 36.6, 0.2, 0.42)
            bar(gold, F, u, v, 36.3, 36.7, 0.2, 0.55)
            # A great bracket between the arches, leaves and a mask on it.
            m = min(max(s, -h + 0.35), h - 0.35)
            k.add(clay, [F(m - 0.32, 36.9, 0.2), F(m + 0.32, 36.9, 0.2), F(m + 0.7, 38.9, 1.1), F(m - 0.7, 38.9, 1.1), F(m - 0.7, 38.9, 0.2), F(m + 0.7, 38.9, 0.2)], [(3, 2, 1, 0), (0, 4, 3), (2, 5, 1), (4, 5, 2, 3)], 20)
            k.ball(clay, 0.36, F(m, 38.1, 0.85), (1, 1.2, 0.9), 8, 6)
            for q in (-0.38, 0.38):
                k.ball(clay, 0.24, F(m + q, 38.55, 0.95), segs=7, rings=5)
        wide = 1.45 if corner else 2.15
        for s in at:
            for y in (17.75, 21.15, 24.6, 28.05, 31.4):
                window(F, s, y, 0, wide)
                if y < 31:
                    carving(F, s, y + 1.72, 0.14, wide + 0.15)
            window(F, s, 34.5, 0.2, wide, 2.0)
            carving(F, s, 36.05, 0.3, wide - 0.1, 0.7)
            arched(gold, pane, int(rnd.integers(4)) / 4, F, s, 36.75, 37.75 + 0.3 * corner, 0.72 if corner else 1.02, 0.2, 0.3, 0.3, 0.25, False)
            window(F, s, 13.95, 0.2, wide)
            for q in (-w / 4, w / 4):
                window(F, s + q, 41.0, 0.0, 1.05, 1.45)
        for y in (32.35, 32.95):
            bar(gold, F, -h - 0.05, h + 0.05, y, y + 0.22, 0, 0.36)
        bar(gold, F, -h - 0.1, h + 0.1, 16.0, 16.4, 0, 0.45)
        bar(gold, F, -h - 0.15, h + 0.15, 11.5, 11.85, 0, 0.6)
        bar(gold, F, -h - 0.1, h + 0.1, 10.7, 11.5, 0, 0.36)
        for y in (13.0, 14.9, 15.5):                                                          # deep joints in the stone of this floor
            block(dark, F, -h + 0.05, h - 0.05, y, y + 0.05, 0.16, 0.215)
        bar(gold, F, -h - 0.5, h + 0.5, 38.95, 39.35, -0.3, 1.2)
        bar(gold, F, -h - 0.7, h + 0.7, 39.35, 39.75, -0.3, 1.45)
        for i in range(int(F.long / 0.75)):                                                   # a crest of leaves along the edge
            k.ball(clay, 0.21, F(-h + 0.4 + 0.75 * i, 39.86, 1.32), (1, 0.8, 0.7), 6, 4)
        bar(red_skin, F, -h - 0.1, h + 0.1, 42.0, 42.35, -0.3, 0.3)
        # Windows of the mansard: square ones low, round-headed ones above.
        for i, s in enumerate(at):
            d, u = -0.12, wide / 2
            block(red, F, s - u - 0.08, s + u + 0.08, 42.75, 44.75, d - 0.8, d + 0.12)
            window(F, s, 43.75, d + 0.12, wide - 0.3, 1.75)
            block(red, F, s - u - 0.28, s + u + 0.28, 44.75, 44.95, d - 0.8, d + 0.3)
            if corner:
                break
            for q in ((-0.75, 0.75) if i in (0, n - 1) else (0,)):
                x = s + q + (0.45 if i == 0 else -0.45 if i == n - 1 else 0)
                block(red, F, x - 0.62, x + 0.62, 45.4, 46.2, -1.7, -0.6)
                k.add(red, [F(x + 0.62 * math.cos(math.pi * j / 8), 46.2 + 0.62 * math.sin(math.pi * j / 8), e) for e in (-2.2, -0.6) for j in range(9)],
                      [(j, 9 + j, 10 + j, j + 1)[::-1] for j in range(8)] + [tuple(range(9, 18))], 40)
                arched(red_skin, pane, int(rnd.integers(4)) / 4, F, x, 45.5, 46.2, 0.46, -0.6, 0.14, 0.08, 0.25, False)
        # The rail along the roof's edge.
        G = edge(*[tuple(p) for p in (inset(3.0)[{0: 0, 1: 1, 2: 2}[order.index(a)]], inset(3.0)[order.index(a) + 1])])
        g = G.long / 2
        for y in (48.0, 48.85):
            k.pipe(red, [G(-g, y), G(g, y)], 0.05, 4)
        m = max(1, round(G.long / 1.5))
        for i in range(m):
            u, v = -g + G.long * i / m, -g + G.long * (i + 1) / m
            k.pipe(red, [G(u, 47.7), G(u, 48.9)], 0.05, 4)
            k.pipe(red, [G(u, 48.4), G((u + v) / 2, 48.8), G(v, 48.4), G((u + v) / 2, 48.05), G(u, 48.4)], 0.035, 4)
        # The street: two floors of shops under golden stone, and the porch.
        street = lambda s: float(np.interp(s, (-h, h), ground))  # noqa: E731
        for i, s in enumerate(at):
            if porch and porch[0] <= i <= porch[1]:
                continue
            y = street(s)
            if corner:                                                                       # the bank's old door on the corner, a pediment over it
                window(F, s, 9.4, 0.2, 1.3, 2.0)
                block(dark, F, s - 0.95, s + 0.95, y - 0.4, y + 2.9, 0.2, 0.3)
                for q in (-1.25, 1.25):
                    bar(gold, F, s + q - 0.3, s + q + 0.3, FOOT, y + 4.2, 0.2, 0.6, False)
                bar(gold, F, s - 1.6, s + 1.6, y + 2.9, y + 4.3, 0.2, 0.5)
                carving(F, s, y + 3.6, 0.6, 1.9, 0.9)
                k.add(clay, [F(s + a, y + 4.3 + b, e) for e in (0.2, 0.85) for a, b in ((-1.75, 0), (1.75, 0), (0, 1.25))], [(3, 4, 5)[::-1], (0, 3, 5, 2), (2, 5, 4, 1), (1, 4, 3, 0)], 20)
                continue
            window(F, s, 9.6, 0.2, 2.5, 1.8)
            block(clay, F, s - 1.4, s + 1.4, 7.5, 8.3, 0.18, 0.28)
            sheet(pane, F, s - 1.45, s + 1.45, y + 0.35, 7.2, 0.23, 0.02, 0.48, 0.0, 0.9)
            bar(gold, F, s - 1.65, s + 1.65, 7.15, 7.4, 0.2, 0.45)
        for i in range(n + 1):
            if porch and porch[0] < i <= porch[1]:
                continue
            s = -h + w * i
            bar(gold, F, s - (0.35 if i else 0), s + (0.35 if i < n else 0), FOOT, 10.7, 0.2, 0.42, False)
        if porch:
            u, v = -h + w * porch[0] + 0.45, -h + w * (porch[1] + 1) - 0.45
            y = street((u + v) / 2)
            block(dark, F, u, v, y - 1, 10.6, 0.1, 0.22)
            gate = (u + v) / 2
            arched(gold, pane, 0.25, F, gate, y + 0.1, y + 3.3, 1.35, 0.24, 0.5, 0.35)
            for s in (u + 1.3, v - 1.3):
                window(F, s, 9.2, 0.24, 1.9, 1.7)
                window(F, s, y + 2.2, 0.24, 1.8, 2.8)
            bar(gold, F, u, v, 7.4, 7.9, 0.2, 0.4)
            bar(gold, F, u - 0.6, v + 0.6, 10.4, 11.5, 0.2, 1.9)
            bar(gold, F, u - 0.8, v + 0.8, 11.5, 11.85, 0.2, 2.15)
            for s in (u + (v - u) / 3, u + 2 * (v - u) / 3):
                x, _, z = F(s, 0, 1.25)
                k.turned(rock, [(0.0, y - 0.5), (0.68, y - 0.5), (0.68, y + 0.5), (0.52, y + 0.7), (0.52, y + 3), (0.44, 9.4), (0.0, 9.4)], 14, (x, 0, z), angle=50)
                k.turned(clay, [(0.0, 9.4), (0.46, 9.4), (0.5, 9.7), (0.72, 10.05), (0.62, 10.15), (0.75, 10.4), (0.0, 10.4)], 14, (x, 0, z), angle=50)
            for s in (u - 0.3, v + 0.3):
                bar(gold, F, s - 0.4, s + 0.4, FOOT, 10.4, 0.2, 1.75, False)

    red_skin = Skin(picture("dom_paint", np.clip(np.ones((64, 64, 3)) * rgb(0xa35d50) * (1 + 0.06 * noise((64, 64), 9, 9, rnd))[..., None], 0, 1), 0.75), 6.0)
    order = [D, B2, B1, A]
    front(D, B2, 8, (0.4, 1.7))
    front(B2, B1, 1, (1.8, 2.4), None, True)
    front(B1, A, 7, (2.7, 3.2), (2, 4))

    # Behind: plain brick with odd windows.
    walls = [A] + BACK + [D]
    for a, b in zip(walls, walls[1:]):
        F = edge(a, b)
        n = int(F.long / 3.2)
        for i in range(n):
            for y in (13.9, 17.7, 21.1, 24.6, 28.0, 31.4, 34.6, 37.8, 41.0, 44.6):
                if y > 17 or a != A and y > 12:
                    window(F, -F.long / 2 + F.long * (i + 0.5) / n, y, 0, 1.5, 2.0)
        bar(brick, F, -F.long / 2, F.long / 2, 42.0 if a == A or b == D else FLAT, FLAT + 0.8 if a != A and b != D else 42.2, -0.3, 0.02)
    # On the roof: the lift house and its red screen.
    k.box(red, (9.6, 3.0, 5.6), (-9.0, FLAT, 0.4), lambda x, y, z: (-9.0 + (x + 9.0) * 0.88 - (z - 0.4) * 0.47, y, 0.4 + (x + 9.0) * 0.47 + (z - 0.4) * 0.88))
    k.pipe(red, [(-16, FLAT, 6), (-16, FLAT + 9, 6)], 0.07, 6, 0.03)

    # The low shops beside it on Cambie Street.
    low = [(12.4, 0.3), (19.3, -11.9), (26.5, -8.5), (14.2, 13.4), (5.6, 13.4)]
    mass(gold, low, FOOT, 9.6, [[0, 1, 2, 3], [0, 3, 4]], 0.5, top)
    for a, b, n in ((low[1], low[2], 2), (low[2], low[3], 7), (low[3], low[4], 2)):
        F = edge(a, b)
        h = F.long / 2
        bar(gold, F, -h - 0.1, h + 0.1, 9.1, 9.75, 0, 0.4)
        bar(gold, F, -h, h, 4.9, 5.3, 0, 0.25)
        for i in range(n):
            s = -h + F.long * (i + 0.5) / n
            window(F, s, 7.2, 0, 2.2, 1.9)
            sheet(pane, F, s - 1.4, s + 1.4, 0.7, 4.7, 0.03, 0.27, 0.73, 0.0, 0.9)

    skins = [skin.solid("dom" + str(i)) for i, skin in enumerate((brick, gold, leaf, pane, tin, top, red_skin)) if skin.pts]
    o = join(skins + [k.node(name + "-kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 9.0, 0.55, 14, False)
    return o


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (-5, 25, 0), 56, ((225, 6), (160, 10), (20, 20), (195, 35)), 700)

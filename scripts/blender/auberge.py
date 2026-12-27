"""The Auberge Vancouver tower and its podium ( 1999 ) for City Drive: a bowed front of green-blue glass under a great curved visor on columns, pale stone
with square windows on its other sides, over a long stone podium with a few windows.
  python auberge.py OUT id [preview]    ( x 44.5 degrees from north )
Its plan is the open map's, its heights the public lidar's; its look is from a photo looked at only."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402
from brickwork import bar, edge, rect, sheet  # noqa: E402
from glasstower import Even, Skin, clump, curtain, gravel, leaves, lid, parapet, plain, right, slab, wrap  # noqa: E402
from grand import ashlar  # noqa: E402
from lib import export, join, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402

BOW = [(-13.4, -9.1), (-7.2, -10.2), (0.1, -10.6), (7.6, -10.3), (12.9, -8.8), (17.8, -6.7), (22.2, -3.9)]
BACK = [(16.9, -0.8), (17.6, 10.9), (-12.4, 11.2), (-12.5, 6.6), (-15.1, 6.6), (-15.0, -4.4), (-13.5, -4.3)]
BASE, FOOT, ROOF, N = 20.0, 27.0, 90.4, 22
FLOOR = (ROOF - FOOT) / N


def pale(name, seed, floors=4, bays=3, px=128, wide=160):
    """Cream stone panels with a pair of green windows to a bay."""
    H, W = floors * px, bays * wide
    rnd = np.random.default_rng(seed)
    y, x = np.mgrid[0:H, 0:W]
    row, col, fy, fx = y // px, x // wide, (y % px) / px, (x % wide) / wide
    c = np.ones((H, W, 3)) * rgb(0xdcd6c9) * (1 + 0.05 * noise((H, W), 50, 50, rnd))[..., None]
    c[(fy < 0.02) | (np.abs(fy - 0.76) < 0.01) | (np.abs(fx - 0.06) < 0.006)] *= 0.86
    win = (fy > 0.2) & (fy < 0.74) & (fx > 0.16) & (fx < 0.86)
    own = rnd.uniform(0.8, 1.15, (floors, bays))[row, col]
    g = (rgb(0x86aaa8) + (rgb(0x5a7c7c) - rgb(0x86aaa8)) * ((fy - 0.2) / 0.54)[..., None]) * own[..., None]
    c[win] = g[win]
    c[win & (rnd.random((floors, bays)) < 0.3)[row, col] & (fy < 0.48)] = rgb(0xc9c7bb)
    edge_ = win & ((fy < 0.225) | (fy > 0.715) | (fx < 0.18) | (fx > 0.84) | (np.abs(fx - 0.5) < 0.012))
    c[edge_] = rgb(0xe8e8e2)
    return picture(name, np.clip(c, 0, 1), 0.6)


def build(name):
    rnd = np.random.default_rng(77)
    glass = Skin(curtain("aub_glass", 0x92b7bd, 0x6d959d, 0xc3d0ce, 6, 6, 0x7fa3a6, 0.26, 0.045, 0.12, 0xc6d0cb, seed=71), 1.0)
    side = Skin(pale("aub_side", 72), 1.0)
    cream = Skin(plain("aub_cream", 0xe0dacd, 0.7, 0.05), 6.0)
    wall = Skin(picture("aub_wall", np.clip(0.4 * ashlar(512, 512, 64, rnd, 0xcfc5b6) + 0.6 * rgb(0xcfc5b6), 0, 1), 0.8), 7.0)
    belt = Even(plain("aub_belt", 0x9d9184, 0.8), 6.0)
    visor, shop = Even(plain("aub_visor", 0xd9cdb8, 0.5), 6.0), Skin(curtain("aub_shop", 0x8aa7a9, 0x5f7a7c, 0x4c6b63, 1, 6, bar_=0.05, blinds=0, lamps=0.35, seed=73), 1.0)
    top, leaf = Even(gravel("aub_roof"), 8.0), Skin(leaves("aub_leaf", 0x5f8a45), 2.0)
    ring = BOW + BACK
    assert right(ring) == ring
    wrap(glass, BOW, BOW, FOOT, ROOF, 9.6, 6 * FLOOR, False)
    rest = [BOW[-1]] + BACK + [BOW[0]]
    wrap(glass, rest[:2], rest[:2], FOOT, ROOF, 9.6, 6 * FLOOR, False)
    wrap(side, rest[1:], rest[1:], BASE - 0.5, ROOF, 12.0, 4 * FLOOR, False)
    parapet(cream, top, ring, ROOF, 0.9, 0.4)
    # two open storeys over the podium: the glass stands back, round columns hold the front
    back = [(-13.5, -4.3), (-13.4, -6.6), (-7.2, -7.6), (0.1, -8.0), (7.6, -7.7), (12.9, -6.2), (16.6, -4.2), (16.9, -0.8)]
    wrap(shop, back, back, BASE - 0.5, FOOT, 9.6, 3.6, False)
    lid(cream, ring, FOOT, False)
    for x, z in BOW[:-1]:
        c = right([(x + 0.55 * np.cos(t), z + 1.0 + 0.55 * np.sin(t)) for t in np.arange(8) * np.pi / 4])
        wrap(cream, c, c, BASE - 0.5, FOOT, 3.5, 6)
    # the visor: a deep curved edge standing out over the front, columns under it, the top floors set back behind
    small = right([(-10.0, -5.6), (0.1, -7.0), (12.0, -5.6), (15.0, -0.5), (15.0, 6.5), (-10.0, 6.8)])
    wrap(glass, small, small, ROOF, 95.4, 9.6, 6 * FLOOR)
    lid(top, small, 95.4)
    lip = [(-14.6, -10.0), (-7.5, -12.0), (0.1, -12.6), (8.0, -12.2), (13.8, -10.4), (19.2, -7.9), (24.6, -4.2)]
    plate = right(lip + [(16.0, -2.2), (0.1, -5.0), (-11.8, -4.2)])
    slab(visor, plate, 95.4, 97.6)
    for x, z in BOW[:-1]:
        c = right(rect(x - 0.4, x + 0.4, z + 0.2, z + 1.0))
        wrap(cream, c, c, ROOF, 95.4, 6, 6)
    # the podium
    pod = right([(-15.0, -11.1), (41.3, -10.5), (40.7, 17.3), (-15.3, 16.7)])
    for y0, y1, skin in ((-6.0, 7.4, wall), (7.4, 8.2, belt), (8.2, 14.6, wall), (14.6, 15.3, belt), (15.3, BASE, wall)):
        wrap(skin, pod, pod, y0, y1, 7, 7, True, 0, y0 / 7)
    parapet(cream, top, pod, BASE, 1.0, 0.5)
    for a, b in zip(pod, pod[1:] + pod[:1]):
        F = edge(a, b)
        n = max(3, int(F.long / 5.4))
        blank = a[0] > 40 and b[0] > 40
        for i in range(n):
            s = (i - (n - 1) / 2) * F.long / n
            for y in () if blank else (9.6, 16.0) if i % 3 == 1 or F.long < 35 else (16.0,) if i > n // 2 else ():
                sheet(shop, F, s - 0.95, s + 0.95, y, y + 2.3, 0.03, 0, 0.334, 0, 1)
                bar(cream, F, s - 1.1, s + 1.1, y - 0.2, y, 0, 0.12)
            sheet(shop, F, s - 1.9, s + 1.9, 0.5, 4.2, 0.03, 0, 0.667, 0, 1)
            bar(cream, F, s - 2.05, s + 2.05, 4.2, 4.6, 0, 0.35)
    big = edge(*next((a, b) for a, b in zip(pod, pod[1:] + pod[:1]) if a[0] > 40 and b[0] > 40))
    sheet(shop, big, -3.4, 3.4, 9.0, 14.2, 0.09, 0, 0.5, 0, 1)
    for _ in range(26):
        clump(leaf, rnd, rnd.uniform(24, 39), BASE + 0.6, rnd.choice((-8.6, 14.8)) + rnd.uniform(-0.8, 0.8), rnd.uniform(0.6, 1.2))
    for x in np.linspace(-12, 20, 16):
        clump(leaf, rnd, x, BASE + 1.0, -10.0, rnd.uniform(0.5, 0.8))
    o = join([s.solid("aub" + str(i)) for i, s in enumerate((glass, side, cream, wall, belt, visor, shop, top, leaf))], name)
    shade(o, 6.0, 0.5, 12, False)
    return o


if __name__ == "__main__":
    folder, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(folder, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (8, 46, 0), 150, ((130, -4), (180, 8), (0, 15), (290, 15)), 900)
        look(sys.argv[3] + "-low", (15, 14, 0), 60, ((140, 5),), 900)

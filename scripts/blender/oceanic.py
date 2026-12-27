"""Oceanic Plaza ( 1977 ) on West Hastings and Burrard for City Drive: a block of sea-green glass between slim white fins that run from the ground past
the roof.
  python oceanic.py OUT id [preview]    ( x 23.7 degrees from north )
Its plan and heights are off the open map and the public lidar; its look is from a photo looked at only."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from glasstower import Even, Skin, bar, curtain, edge, gravel, lid, np, out, parapet, picture, plain, rect, rgb, right, slab, wrap  # noqa: E402
from lib import export, join, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look, noise  # noqa: E402

BOX, FOOT, N, ROOF = (-18.1, 18.1, -19.6, 19.6), 7.0, 23, 96.6
FLOOR = (ROOF - FOOT) / N


def panes(name, seed=3, floors=8, bays=8, px=96, wide=52):
    H, W = floors * px, bays * wide
    rnd = np.random.default_rng(seed)
    y, x = np.mgrid[0:H, 0:W]
    row, col, fy, fx = y // px, x // wide, (y % px) / px, (x % wide) / wide
    own = rnd.uniform(0.82, 1.2, (floors, bays))[row, col]
    c = (rgb(0x5f8a80) + (rgb(0x3f655e) - rgb(0x5f8a80)) * np.clip(fy / 0.6, 0, 1)[..., None]) * (own * (1 + 0.12 * noise((H, W), 40, 90, rnd)))[..., None]
    blind = (rnd.random((floors, bays)) < 0.22)[row, col] & (fy < rnd.uniform(0.2, 0.6, (floors, bays))[row, col])
    c[blind] = rgb(0x95b0a3)
    panel = fy > 0.6
    c[panel] = (rgb(0x86ab9b) * (0.95 + 0.1 * noise((H, W), 60, 60, rnd))[..., None] * own[..., None] ** 0.3)[panel]
    c[(np.abs(fy - 0.6) < 0.014) | (fy < 0.022)] = rgb(0xd0dad3)
    c[(fx < 0.022) | (fx > 0.978)] = rgb(0xbccac2)
    return picture(name, np.clip(c, 0, 1), 0.2)


def build(name):
    wall = Skin(panes("ocn_wall"), 1.0)
    lobby = Skin(curtain("ocn_lobby", 0x8fa8a0, 0x4c5f5b, 0xc4cdc8, 1, 6, bar_=0.035, blinds=0.0, lamps=0.4, seed=5), 1.0)
    white, soffit = Even(plain("ocn_fin", 0xdde2dd, 0.5), 4.0), Even(plain("ocn_under", 0xa9aca6, 0.8), 4.0)
    top, plant = Even(gravel("ocn_roof"), 8.0), Skin(plain("ocn_plant", 0xa8b0a9, 0.8), 6.0)
    ring = right(rect(*BOX))
    wrap(wall, ring, ring, FOOT, ROOF, 8 * 1.51, 8 * FLOOR)
    parapet(white, top, ring, ROOF, 0.5, 0.3)
    small = out(ring, -2.2)
    wrap(lobby, small, small, -3, FOOT, 9, FOOT + 3)
    slab(soffit, ring, FOOT - 0.5, FOOT)
    for a, b in zip(ring, ring[1:] + ring[:1]):
        F = edge(a, b)
        n = round(F.long / 3.02)
        for i in range(n + 1):
            s = -F.long / 2 + F.long * i / n
            bar(white, F, s - 0.17, s + 0.17, -3, ROOF + 1.7, 0.0, 0.55, False)
    house = right(rect(-6.2, 6.4, -9.0, 9.6))
    wrap(plant, house, house, ROOF, 103.4, 6, 6)
    parapet(plant, top, house, 103.4, 0.4)
    o = join([s.solid("ocn" + str(i)) for i, s in enumerate((wall, lobby, white, soffit, top, plant))], name)
    shade(o, 7.0, 0.55, 12, False)
    return o


if __name__ == "__main__":
    folder, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(folder, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (0, 50, 0), 160, ((215, -8), (30, 6), (135, 30)), 900)
        look(sys.argv[3] + "-low", (0, 10, -10), 60, ((215, 4),), 900)

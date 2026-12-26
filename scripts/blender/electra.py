"""The Electra ( 1957, Thompson Berwick and Pratt; the BC Electric's head office ) for City Drive: a slim lozenge of sea-green glass over grey enamel,
steel ribs from the street to a brim of louvres, and a dark green house of louvres on its roof.
  python electra.py OUT id [preview]    ( x 45 degrees from north: Burrard Street x minus, Nelson Street z plus )
Its plan and heights are off the public lidar and OpenStreetMap; its look is from photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from glasstower import Skin, bar, curtain, edge, gravel, lid, np, out, parapet, picture, plain, rgb, right, slab, wrap  # noqa: E402
from lib import export, join, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look, noise  # noqa: E402

RING = right([(-17.6, -46.9), (-3.4, -46.9), (-1.2, -36), (0.9, -21), (0.9, -12), (-1.2, 3), (-3.4, 14.4), (-17.6, 14.4), (-20.0, 3), (-22.0, -12), (-22.0, -21), (-20.0, -36)])
HOUSE = right([(-13.6, -36.5), (-6.8, -36.5), (-4.4, -20), (-4.4, -13), (-6.8, 5), (-13.6, 5), (-16.6, -13), (-16.6, -20)])
HALL = right([(-36.2, 12.5), (-21, 12.5), (-18, 14.5), (-3, 14.5), (1.0, -8), (18.3, -8), (18.6, 31.5), (-35.4, 31.5)])
SIDE = [(1.2, -38), (22.0, -38), (22.0, -9), (1.2, -9)]
FLOOR, ROOF = 3.66, 80.6


def louvres():
    """Upright green blades with dark between them. 2 m of it."""
    y, x = np.mgrid[0:256, 0:256]
    f = (x % 32) / 32
    c = rgb(0x4d6b69) * (0.45 + 0.75 * np.clip(1 - np.abs(f - 0.35) * 2.4, 0, 1))[..., None]
    c[(y < 10) | (y > 246)] = rgb(0x35504e)
    return picture("ele_louvre", np.clip(c * (1 + 0.05 * noise((256, 256), 30, 30, np.random.default_rng(3)))[..., None], 0, 1), 0.6)


def build(name):
    wall = Skin(curtain("ele_wall", 0xc4e8e4, 0x8fc2be, 0x959d9b, 4, 8, half=(0xbdb9b5, 0.38), blinds=0.06, blind=0xd6dcd4, bar_=0.05, vary=0.09, thin=0.2, seed=57, gleam=0.5), 1.0)
    rib, blade = Skin(plain("ele_rib", 0x687072, 0.45), 3.0), Skin(louvres(), 2.4)
    top, pale = Skin(gravel("ele_roof"), 8.0), Skin(plain("ele_pale", 0xc4c5c0, 0.75), 5.0)
    shop = Skin(curtain("ele_shop", 0x6c8a8e, 0x2a363a, 0x565c5c, 1, 6, blinds=0.1, lamps=0.25, seed=5), 1.0)
    tile = Skin(plain("ele_tile", 0x5b8a93, 0.4, 0.12), 2.0)

    wrap(wall, RING, RING, 4.4, ROOF, 8 * 1.22, 4 * FLOOR)
    wrap(shop, RING, RING, -2, 4.4, 9, 5.4)
    # A rib at every second pane, from the first floor to the brim, and a heavier one where the plan turns.
    for a, b in zip(RING, RING[1:] + RING[:1]):
        F = edge(a, b)
        n = max(1, round(F.long / 2.44))
        for i in range(n):
            s = -F.long / 2 + F.long * i / n
            w = 0.16 if i else 0.24
            bar(rib, F, s - w / 2, s + w / 2, 0, ROOF, 0, 0.28 if i else 0.36, False)
    slab(pale, out(RING, 0.15), 4.0, 4.8)
    # The brim: a flat ring of blades standing out from under the roof's edge.
    slab(rib, out(RING, 0.3), ROOF - 0.35, ROOF)
    wide, thin = out(RING, 2.1), out(RING, 0.0)
    for a, b, c, d in zip(wide, wide[1:] + wide[:1], thin[1:] + thin[:1], thin):
        n = max(2, round(math.dist(a, b) / 1.22))
        for i in range(n):
            for e0, e1, y in ((i / n, (i + 0.42) / n, ROOF + 0.35),):
                p = [tuple(np.array(u) + (np.array(v) - np.array(u)) * e) for u, v, e in ((a, b, e0), (a, b, e1), (d, c, e1), (d, c, e0))]
                rib.poly(*[(x, y, z) for x, z in p[::-1]])
                rib.poly(*[(x, y - 0.12, z) for x, z in p])
        F = edge(a, b)
        bar(rib, F, -F.long / 2, F.long / 2, ROOF + 0.1, ROOF + 0.5, -0.14, 0.0)
    parapet(rib, top, RING, ROOF, 0.6)
    wrap(blade, HOUSE, HOUSE, ROOF, ROOF + 11.2, 2.4, 11.2)
    lid(top, HOUSE, ROOF + 10.9)
    # The low halls at its foot.
    for ring, high in ((HALL, 8.4), (SIDE, 17.8)):
        ring = right(ring)
        wrap(shop, ring, ring, -2, 4.2, 9, 4.2)
        wrap(pale if high < 10 else tile, ring, ring, 4.2, high, 5, 5)
        parapet(pale, top, ring, high, 0.7)
    for a, b in zip(right(SIDE), right(SIDE)[1:] + right(SIDE)[:1]):
        F = edge(a, b)
        for y in (6.0, 9.6, 13.2):
            for i in range(int(F.long // 3.4)):
                s = -F.long / 2 + 1.2 + 3.4 * i
                k = len(wall.pts)
                wall.pts += [F(s, y, 0.05), F(s + 2.4, y, 0.05), F(s + 2.4, y + 2.1, 0.05), F(s, y + 2.1, 0.05)]
                wall.at += [(i % 4 / 4 + 0.01, 0.11), (i % 4 / 4 + 0.24, 0.11), (i % 4 / 4 + 0.24, 0.24), (i % 4 / 4 + 0.01, 0.24)]
                wall.faces.append((k + 3, k + 2, k + 1, k))
    o = join([s.solid("ele" + str(i)) for i, s in enumerate((wall, rib, blade, top, pale, shop, tile))], name)
    shade(o, 7.0, 0.55, 12, False)
    return o


if __name__ == "__main__":
    out_, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out_, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (-9, 44, -12), 150, ((225, 8), (45, 8), (100, 25)), 900)

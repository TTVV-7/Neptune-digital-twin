"""Canaccord Genuity Place ( 1981 ), the tower over Pacific Centre on Granville Street, for City Drive: level bands of cream panels and bronze glass, its
corners shaved off, a deep blank band round the top.
  python canaccord.py OUT id [preview]    ( x 44.5 degrees from north )
Its plan and heights are off the open map and the public lidar; its look is from a photo looked at only. The sign is left off."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from glasstower import Even, Skin, curtain, gravel, lid, np, out, parapet, picture, plain, rgb, right, wrap  # noqa: E402,F401
from lib import export, join, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look, noise  # noqa: E402

H, FOOT, N, ROOF, RIM = 18.95, 12.6, 23, 99.1, 104.0
FLOOR = (ROOF - FOOT) / N


def bands(name, seed=4, floors=8, bays=8, px=96, wide=56):
    """Each storey a row of bronze panes over a row of cream panels."""
    T, W = floors * px, bays * wide
    rnd = np.random.default_rng(seed)
    y, x = np.mgrid[0:T, 0:W]
    row, col, fy, fx = y // px, x // wide, (y % px) / px, (x % wide) / wide
    own = rnd.uniform(0.75, 1.3, (floors, bays))[row, col]
    c = (rgb(0x57524f) + (rgb(0x3a3636) - rgb(0x57524f)) * np.clip(fy / 0.6, 0, 1)[..., None]) * (own * (1 + 0.14 * noise((T, W), 40, 90, rnd)))[..., None]
    sky = (rnd.random((floors, bays)) < 0.18)[row, col]
    c[sky] = c[sky] * 0.4 + rgb(0x7e8894) * 0.6
    c[(fx < 0.03) | (fx > 0.97)] = rgb(0x2d2a29)
    panel = fy > 0.6
    c[panel] = (rgb(0xc9bfb0) * (0.97 + 0.06 * noise((T, W), 70, 50, rnd))[..., None])[panel]
    c[panel & ((fx < 0.014) | (fx > 0.986))] = rgb(0x9c9488)
    c[(np.abs(fy - 0.6) < 0.012) | (fy < 0.03)] = rgb(0x6b645b)
    return picture(name, np.clip(c, 0, 1), 0.3)


def cream(name, seed=5):
    """The blank band: tall panels with a joint between."""
    rnd = np.random.default_rng(seed)
    c = np.ones((128, 256, 3)) * rgb(0xc9bfb0) * (0.97 + 0.06 * noise((128, 256), 60, 60, rnd))[..., None]
    c[:, ::64] = c[:, 1::64] = rgb(0x9c9488)
    c[62:64] = rgb(0xaaa194)
    return picture(name, np.clip(c, 0, 1), 0.7)


def build(name):
    wall, blank = Skin(bands("cnc_wall"), 1.0), Skin(cream("cnc_blank"), 1.0)
    foot = Skin(curtain("cnc_foot", 0x4c4a4a, 0x2f2d2d, 0x8d857a, 2, 6, bar_=0.05, blinds=0.0, lamps=0.3, seed=6), 1.0)
    top, plant = Even(gravel("cnc_roof"), 8.0), Even(plain("cnc_plant", 0xa29a8d, 0.8), 4.0)
    k, w = 1.35, H - 1.2
    ring = right([(H, -w + k), (H, w - k), (H - k, w), (-H + k, w), (-H, w - k), (-H, -w + k), (-H + k, -w), (H - k, -w)])
    wrap(foot, ring, ring, -3, FOOT, 9, 7.8)
    wrap(wall, ring, ring, FOOT, ROOF, 12.0, 8 * FLOOR)
    wrap(blank, ring, ring, ROOF, RIM, 6.0, RIM - ROOF)
    inner = out(ring, -0.6)
    wrap(plant, inner[::-1], inner[::-1], ROOF + 1.2, RIM, 4, 4)
    lid(top, inner, ROOF + 1.2)
    for i in range(len(ring)):
        j = (i + 1) % len(ring)
        a, b, c, d = ring[i], ring[j], inner[j], inner[i]
        plant.poly(*[(p[0], RIM, p[1]) for p in (d, c, b, a)][::1])
        plant.poly(*[(p[0], RIM - 0.02, p[1]) for p in (a, b, c, d)])
    for house in (right([(16, 7), (-16.2, 7), (-16.4, 12.2), (-14.5, 14), (14.5, 14.2), (16, 12.8)]), right([(3.3, 7.1), (3.1, -0.4), (-3.7, -0.3), (-3.5, 7.1)])):
        wrap(blank, house, house, ROOF + 1.2, 107.0, 6, 6.7)
        lid(top, house, 107.0)
    o = join([s.solid("cnc" + str(i)) for i, s in enumerate((wall, blank, foot, top, plant))], name)
    shade(o, 7.0, 0.55, 12, False)
    return o


if __name__ == "__main__":
    folder, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(folder, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (0, 50, 0), 165, ((25, -6), (205, 8), (315, 32)), 900)
        look(sys.argv[3] + "-low", (0, 92, 0), 50, ((25, 24),), 900)

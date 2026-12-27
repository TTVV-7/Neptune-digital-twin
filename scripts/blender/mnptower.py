"""The MNP Tower ( 2014 ) behind the Marine Building for City Drive: a leaf of blue glass, one long side dark and nearly flat and dashed with white,
the rest of it bowed and paler, meeting in a sharp edge that is also the peak of its sloping roof.
  python mnptower.py OUT id [preview]    ( x 23.7 degrees from north )
Its plan is off the open map, its roof fitted to the public lidar; its look is from a photo looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from glasstower import Even, Skin, beam, curtain, gravel, lid, np, out, parapet, picture, plain, rgb, right, slab, wrap  # noqa: E402
from lib import export, join, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look, noise  # noqa: E402

FLOOR, FOOT = 3.85, 11.0
# The flat side from its sharp edge to its other end, and the bowed side back again.
FLAT = [(-12.0, 16.6), (-7.2, 14.2), (-3.0, 12.6), (2.1, 11.1), (6.8, 10.3), (15.9, 9.3), (21.3, 9.0)]
BOW = [(21.3, 9.0), (21.9, 4.8), (17.8, -0.8), (14.8, -4.7), (11.0, -8.6), (6.6, -11.8), (0.5, -14.0), (-6.4, -14.2), (-13.9, -12.6), (-16.2, -10.7),
       (-16.9, -8.7), (-17.7, -4.9), (-17.7, 1.1), (-17.0, 5.6), (-15.9, 9.1), (-14.3, 13.0), (-12.0, 16.6)]
FIT = (140.52, -0.2025, 0.1572, -0.0242, -0.0144, -0.0138)


def roof(x, z):
    return float(np.dot(FIT, (1, x, z, x * x, x * z, z * z)))


def dashed(name, seed=7, floors=8, bays=10, px=96, wide=48):
    """Dark blue glass with white fins, a storey or two long, standing here and there on its joints."""
    H, W = floors * px, bays * wide
    rnd = np.random.default_rng(seed)
    y, x = np.mgrid[0:H, 0:W]
    row, col, fy, fx = y // px, x // wide, (y % px) / px, (x % wide) / wide
    c = rgb(0x5877a6) + (rgb(0x405c8a) - rgb(0x5877a6)) * fy[..., None]
    c = c * (rnd.uniform(0.86, 1.12, (floors, bays))[row, col] * (1 + 0.12 * noise((H, W), 90, 60, rnd)))[..., None]
    c[fy > 0.86] = rgb(0x31456a)
    c[(fx < 0.04) | (np.abs(fy - 0.02) < 0.012)] = rgb(0x2c3e5e)
    for j in range(bays):
        start = rnd.integers(0, 3)
        for i in range(floors):
            if (i + start) % 3:
                c[(row == i) & (col == j) & (fx < 0.085)] = rgb(0xd4dde6)
    return picture(name, np.clip(c, 0, 1), 0.14)


def build(name):
    flat = Skin(dashed("mnp_flat"), 1.0)
    bow = Skin(curtain("mnp_bow", 0x7f9dbf, 0x57769f, 0xa9bccf, 4, 8, band=0xa3b8cb, deep=0.13, bar_=0.03, blinds=0.05, vary=0.10, seed=15), 1.0)
    lobby = Skin(curtain("mnp_lobby", 0x7d95ab, 0x4d6072, 0xb9c6d0, 2, 6, bar_=0.045, blinds=0.0, lamps=0.35, seed=4), 1.0)
    pale, top = Even(plain("mnp_pale", 0xc6d2dc, 0.35), 4.0), Even(gravel("mnp_roof"), 8.0)
    dark = Even(plain("mnp_dark", 0x33445f, 0.3), 4.0)

    def walls(skin, line, bay, tall):
        u = 0.0
        for a, b in zip(line, line[1:]):
            w, k = math.dist(a, b) / bay, len(skin.pts)
            ya, yb = roof(*a), roof(*b)
            skin.pts += [(a[0], FOOT, a[1]), (b[0], FOOT, b[1]), (b[0], yb, b[1]), (a[0], ya, a[1])]
            skin.at += [(u, 0), (u + w, 0), (u + w, (yb - FOOT) / tall), (u, (ya - FOOT) / tall)]
            skin.faces.append((k + 3, k + 2, k + 1, k))
            u += w

    ring = right(FLAT[:-1] + BOW[:-1])
    ways = ring.index(FLAT[1]) > ring.index(FLAT[0])
    walls(flat, FLAT if ways else FLAT[::-1], 15.0, 8 * FLOOR)
    walls(bow, BOW if ways else BOW[::-1], 12.0, 4 * FLOOR)
    # Its rim, the sharp edge up its peak, and the roof behind the rim.
    for a, b in zip(ring, ring[1:] + ring[:1]):
        beam(pale, (a[0], roof(*a), a[1]), (b[0], roof(*b), b[1]), 0.4, 0.7)
    peak = FLAT[0]
    beam(pale, (peak[0], FOOT, peak[1]), (peak[0], roof(*peak) + 0.4, peak[1]), 0.45)
    beam(dark, (peak[0] + 0.9, FOOT, peak[1] - 0.45), (peak[0] + 0.9, roof(*peak) - 0.6, peak[1] - 0.45), 0.7)
    lid(top, out(ring, -0.1), 0, True, lambda x, z: roof(x, z) - 0.5)
    # A line at every fourth floor of the bowed side, which its bends show up.
    for f in range(4, 32, 4):
        y = FOOT + f * FLOOR
        for a, b in zip(BOW, BOW[1:]):
            beam(pale, (a[0], y, a[1]), (b[0], y, b[1]), 0.22, 0.25)
    # The lobby, and the glass hall between it and the Marine Building.
    small = out(ring, -0.8)
    wrap(lobby, small, small, -3.0, FOOT, 10.0, 7.0)
    slab(pale, out(ring, 0.15), FOOT - 0.5, FOOT, True, False)
    hall = right([(-3.0, 12.0), (15.9, 8.8), (24.7, 20.3), (-3.0, 20.5)])
    wrap(lobby, hall, hall, -3.0, 9.4, 10.0, 7.0)
    slab(pale, out(hall, 0.35), 9.4, 9.9, True, False)
    parapet(pale, top, out(hall, 0.35), 9.9, 0.3)
    o = join([s.solid("mnp" + str(i)) for i, s in enumerate((flat, bow, lobby, pale, top, dark))], name)
    shade(o, 7.0, 0.55, 12, False)
    return o


if __name__ == "__main__":
    folder, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(folder, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (2, 74, 0), 235, ((100, -14), (130, 4), (270, 6), (200, 30)), 900)
        look(sys.argv[3] + "-low", (2, 125, 5), 90, ((100, -10), (60, 10)), 900)

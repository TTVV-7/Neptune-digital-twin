"""The TD Tower ( 1972 ) on West Georgia Street for City Drive: a plain box of black glass with a dark band at every floor, two long louvred
slots across its broad sides, and a glass banking hall at its foot.
  python tdtower.py OUT id [preview]    ( x 43.3 degrees from north )
Its plan and heights are off the open map and the public lidar; its look is from a photo looked at only."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from glasstower import Even, Skin, beam, curtain, gravel, lid, parapet, plain, rect, right, slab, wrap  # noqa: E402
from lib import export, join, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look  # noqa: E402

BOX, ROOF, FOOT, N = (-10.8, 24.2, -23.0, 23.9), 124.0, 7.0, 29
FLOOR = (ROOF - 1.0 - FOOT) / N


def build(name):
    glass = Skin(curtain("td_wall", 0x74828c, 0x57646e, 0x3a4248, 4, 8, band=0x3b444c, deep=0.27, bar_=0.025, blinds=0.05, blind=0x8b9399, vary=0.09, seed=12), 1.0)
    lobby = Skin(curtain("td_lobby", 0x5f6c75, 0x39434a, 0x23272a, 1, 6, bar_=0.03, blinds=0.0, lamps=0.5, seed=5), 1.0)
    black, dark = Even(plain("td_black", 0x2b2f33, 0.35), 4.0), Even(plain("td_slot", 0x101214, 0.8), 4.0)
    top, metal = Even(gravel("td_roof"), 8.0), Skin(plain("td_louvre", 0x565d62, 0.5), 3.0)
    x0, x1, z0, z1 = BOX
    ring = right(rect(*BOX))
    # The lobby is set in behind square posts; the glass begins above it.
    small = right(rect(x0 + 2.2, x1 - 2.2, z0 + 2.2, z1 - 2.2))
    wrap(lobby, small, small, -3.0, FOOT, 11, 10)
    lid(black, ring, FOOT, False)
    for i in range(5):
        for x in (x0 + 0.5, x1 - 0.5):
            z = z0 + 0.5 + (z1 - z0 - 1) * i / 4
            beam(black, (x, -3, z), (x, FOOT, z), 0.9)
    for i in range(1, 3):
        for z in (z0 + 0.5, z1 - 0.5):
            x = x0 + 0.5 + (x1 - x0 - 1) * i / 3
            beam(black, (x, -3, z), (x, FOOT, z), 0.9)
    for a, b in zip(ring, ring[1:] + ring[:1]):
        long = abs(b[0] - a[0]) + abs(b[1] - a[1])
        wrap(glass, [a, b], [a, b], FOOT, ROOF - 1.0, 8 * long / round(long / 1.52), 4 * FLOOR, False, 0, 0)
        beam(black, (a[0], FOOT, a[1]), (a[0], ROOF, a[1]), 0.35)
        for f in range(1, N):
            y = FOOT + f * FLOOR
            beam(black, (a[0], y, a[1]), (b[0], y, b[1]), 0.12, 0.1)
        for i in range(1, round(long / 3.04)):
            s = i / round(long / 3.04)
            p = (a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s)
            beam(black, (p[0], FOOT, p[1]), (p[0], ROOF - 1, p[1]), 0.12)
    slab(black, right(rect(x0 - 0.1, x1 + 0.1, z0 - 0.1, z1 + 0.1)), ROOF - 1.0, ROOF, True, False)
    parapet(black, top, ring, ROOF, 0.5, 0.5)
    # The two slots of louvres on each broad side.
    for f in (12, 13):
        y = FOOT + f * FLOOR + FLOOR * 0.72
        for x, e in ((x0, -1), (x1, 1)):
            for h, d, skin in ((0.62, 0.13, dark),):
                p, q = (x + e * d, z0 + 4.2), (x + e * d, z1 - 4.2)
                line = [p, q] if e < 0 else [q, p]
                wrap(skin, line, line, y - h, y + h, 4, 4, False)
                wrap(skin, line[::-1], line[::-1], y - h, y + h, 4, 4, False)
    # On the roof: the plant room and its cooling towers.
    for r, h in ((rect(-7.0, 21.0, -14.5, 14.0), 2.6), (rect(1.5, 12.5, -6.5, 8.0), 5.6)):
        r = right(r)
        wrap(metal, r, r, ROOF, ROOF + h, 3, 3)
        parapet(black, top, r, ROOF + h, 0.4)
    # The banking hall beside it.
    hall = right([(-10.8, 23.5), (-12.6, 21.4), (-21.6, 12.0), (-24.2, 11.7), (-24.2, -13.6), (-19.8, -13.4), (-10.8, -22.9)])
    wrap(lobby, hall, hall, -3.0, 8.4, 11, 11.4)
    slab(black, hall, 8.4, 9.3, False, False)
    parapet(black, top, hall, 9.3, 0.3)
    o = join([s.solid("tdt" + str(i)) for i, s in enumerate((glass, lobby, black, dark, top, metal))], name)
    shade(o, 7.0, 0.55, 12, False)
    return o


if __name__ == "__main__":
    folder, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(folder, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (4, 62, 0), 205, ((235, -14), (215, 6), (45, 6), (225, 30)), 900)
        look(sys.argv[3] + "-low", (0, 14, 0), 90, ((225, 8), (300, 6)), 900)

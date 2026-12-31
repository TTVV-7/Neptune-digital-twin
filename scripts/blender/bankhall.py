"""The banking hall at Burrard and Georgia in Vancouver ( 1973, part of the Royal Centre ): a low square block with its corners notched out into
points, a deep band of pale concrete over tall dark glass. Its plan is from OpenStreetMap and its height from the public lidar; the photo was only
looked at. python bankhall.py OUT id [preview]. x runs north-east along Burrard Street, whose side is +z; y 0 is its sidewalk."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from brickwork import bar, edge  # noqa: E402
from glasstower import Even, Skin, curtain, gravel, lid, out, parapet, plain, right, wrap  # noqa: E402
from hyatt import concrete  # noqa: E402
from lib import export, join, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look  # noqa: E402

DX, DZ, BAND, ROOF = 50.5, 39.5, 12.6, 20.4
PLAN = [(-70.8, -57.6), (-67.8, -60.6), (-66.2, -59.0), (-34.6, -58.6), (-32.9, -60.3), (-29.9, -57.4), (-31.7, -55.7), (-31.8, -24.0), (-30.0, -22.2), (-33.1, -19.3), (-34.8, -21.0), (-66.4, -20.8), (-68.0, -19.3), (-71.1, -22.5), (-69.4, -24.1), (-69.5, -56.2)]


def build(name):
    wall = Skin(concrete("bh_wall", 0xc6c1b6), 1.0)
    glass = Skin(curtain("bh_glass", 0x4a5560, 0x262c33, 0x1d1f22, 2, 8, None, 0.1, 0.03, 0.0, 0x9aa3a6, 0.06, 0.16, None, 0.18, 9), 1.0)
    ledge = Even(plain("bh_ledge", 0xcfcabf, 0.8), 6.0)
    dark = Even(plain("bh_dark", 0x2c2e31, 0.6), 6.0)
    top = Even(gravel("bh_roof", 0x9b9a94), 6.0)
    plan = right([(x + DX, z + DZ) for x, z in PLAN])
    small = out(plan, -1.1)
    wrap(wall, plan, plan, BAND, ROOF, 14, 14)
    lid(ledge, plan, BAND, False)
    parapet(ledge, top, out(plan, -0.02), ROOF - 1.2, 1.2, 0.5)
    wrap(glass, small, small, -3, BAND, 13, 7.8)
    for a, b in zip(plan, plan[1:] + plan[:1]):
        F = edge(a, b)
        h = F.long / 2
        if F.long < 6:
            continue
        n = round(F.long / 6.4)
        for i in range(n + 1):
            s = -h + 0.45 + (F.long - 0.9) * i / n
            bar(ledge, F, s - 0.45, s + 0.45, -3, BAND, -1.1, -0.05, False)
        bar(dark, F, -h + 0.9, h - 0.9, 4.4, 5.0, -1.1, -0.5)
    for x0, x1, z0, z1, t in ((-10, 4, -9, 5, 2.4), (7, 13, -2, 9, 1.6)):
        r = right([(x0, z0), (x1, z0), (x1, z1), (x0, z1)])
        wrap(dark, r, r, ROOF - 1.2, ROOF + t, 6, 6)
        lid(top, r, ROOF + t)
    o = join([s.solid("bh" + str(i)) for i, s in enumerate((wall, glass, ledge, dark, top))], name)
    shade(o, 6.0, 0.5, 12, False)
    return o


if __name__ == "__main__":
    folder, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(folder, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (0, 9, 0), 62, ((220, 6), (30, 20)), 900)

"""The North Shore's port for City Drive: the yellow sulphur pile and its conveyors, a ship loading, and the shipyard's great gantry.
  python northshore.py OUT id...    ( one id a run; x east, z south of 49.3115, -123.1130; metres; icon-places.js with heading 90 )
Shapes from OpenStreetMap; photos looked at only. No names or logos."""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from bcferries import prism, rect, unit  # noqa: E402
from deltaport import beam, house, hull, slab  # noqa: E402
from deltaport import paints as port_paints  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import Kit  # noqa: E402

PILE = [(-135, 100), (-121, 114), (-110, 140), (-99, 235), (-100, 294), (-118, 315), (-145, 316), (-175, 297), (-203, 268), (-209, 249), (-178, 205), (-170, 170), (-172, 130), (-152, 102)]
RUNS = [[(-407, 75), (-278, 104), (-234, 318)], [(-424, -64), (-407, 75)], [(-279, 170), (-423, 147)], [(-138, 293), (-157, 112), (-279, 170)], [(-418, -143), (-398, 10)]]


def sulphur():
    """The stockpile: a long ridge of pure yellow, its sides at the angle it falls, with the conveyors that feed it."""
    k, roll = Kit(), random.Random(6)
    p = {"a": mat("ns_sulphur", 0xF2CB12, 0.9), "b": mat("ns_sulphur2", 0xDDB40C, 0.92), "c": mat("ns_sulphur3", 0xFFDD33, 0.88), "steel": mat("ns_steel", 0x6E767C, 0.55, 0.5),
         "belt": mat("ns_belt", 0x2B2E31, 0.9), "leg": mat("ns_leg", 0x8D9499, 0.6, 0.4)}
    n = 30
    zs = [z for _, z in PILE]
    lo, hi = min(zs), max(zs)
    rows = []
    for i in range(n + 1):
        z = lo + 2 + (hi - lo - 4) * i / n
        cuts = []
        for j in range(len(PILE)):
            (ax, az), (bx, bz) = PILE[j], PILE[(j + 1) % len(PILE)]
            if (az - z) * (bz - z) < 0:
                cuts.append(ax + (bx - ax) * (z - az) / (bz - az))
        left, right = min(cuts), max(cuts)
        mid, half = (left + right) / 2, (right - left) / 2
        top = min(29.0, half * 0.72) * (0.35 + 0.65 * min(1.0, i / 5, (n - i) / 5)) * roll.uniform(0.9, 1.08)
        rows.append([(mid + half * w, top * h, z) for w, h in ((-1.0, 0.0), (-0.68, 0.36), (-0.34, 0.69), (-0.04, 1.0), (0.04, 1.0), (0.34, 0.68), (0.68, 0.35), (1.0, 0.0))])
    for i, (a, b) in enumerate(zip(rows, rows[1:])):
        for j in range(7):
            m = p["c" if (i * 3 + j) % 7 == 0 else "b" if (i + j * 2) % 5 == 0 else "a"]
            k.poly(m, a[j], b[j], b[j + 1], a[j + 1])
    k.poly(p["a"], *rows[0])
    k.poly(p["a"], *rows[-1][::-1])
    for run in RUNS:
        for (ax, az), (bx, bz) in zip(run, run[1:]):
            long = math.hypot(bx - ax, bz - az)
            u = ((bx - ax) / long, (bz - az) / long)
            slab(k, p["belt"], ((ax + bx) / 2, (az + bz) / 2), u, long / 2, 1.6, 9.0, 10.0, True)
            slab(k, p["steel"], ((ax + bx) / 2, (az + bz) / 2), u, long / 2, 1.9, 10.0, 11.6)
            s = 5.0
            while s < long:
                for side in (-1.5, 1.5):
                    x, z = ax + u[0] * s - u[1] * side, az + u[1] * s + u[0] * side
                    beam(k, p["leg"], (x, 0.0, z), (x, 9.0, z), 0.25)
                s += 18.0
    top = max(rows, key=lambda r: r[3][1])[3]                                                 # the stacker's boom out over the ridge
    beam(k, p["steel"], (-157.0, 11.0, 112.0), (top[0], top[1] + 7.0, top[2]), 1.0)
    beam(k, p["leg"], (-157.0, 0.0, 112.0), (-157.0, 24.0, 112.0), 0.8)
    beam(k, p["leg"], (-157.0, 24.0, 112.0), (top[0], top[1] + 7.0, top[2]), 0.25)
    return k.node("vancouver-sulphur", 4.0, ground=False)


def shipyard():
    """The shipyard's goliath: a portal astride the slip, taller than anything round it, with a ship building under it."""
    k, p = Kit(), port_paints()
    blue, yellow = mat("ns_crane", 0x2660A4, 0.55, 0.3), mat("ns_trolley", 0xE0B020, 0.6)
    x0, x1, z = 620.0, 690.0, -420.0
    for x in (x0, x1):
        for dz in (-13.0, 13.0):
            beam(k, blue, (x, 1.0, z + dz), (x, 70.0, z + dz * 0.25), 1.8)
            slab(k, p["black"], (x, z + dz), (0.0, 1.0), 3.0, 1.4, 0.0, 2.2)
        beam(k, blue, (x, 14.0, z - 10.6), (x, 14.0, z + 10.6), 1.0)
        beam(k, blue, (x, 40.0, z - 7.0), (x, 40.0, z + 7.0), 1.0)
    for dz in (-3.2, 3.2):
        beam(k, blue, (x0 - 9.0, 72.0, z + dz), (x1 + 9.0, 72.0, z + dz), 2.2)
    slab(k, yellow, (652.0, z), (1.0, 0.0), 5.0, 5.0, 74.0, 79.0, True)
    for dx in (-2.0, 2.0):
        beam(k, p["steel"], (652.0 + dx, 74.0, z), (652.0 + dx, 30.0, z), 0.15)
    slab(k, p["bottom"], (652.0, z), (0.0, 1.0), 8.0, 7.0, 26.0, 30.0, True)                    # a block of hull coming down
    hull(k, p, (653.0, z + 60.0), (0.0, 1.0), 105.0, 19.0, 11.0, p["bottom"])
    house(k, p, (653.0, z + 30.0), (0.0, 1.0), 19.0, 11.0, 8.0)
    return k.node("vancouver-shipyard", 4.0, ground=False)


def ship():
    """A bulk carrier at the sulphur berth, its hatches open, under the loader."""
    k, p = Kit(), port_paints()
    u = unit(0.86, 0.51)
    v = (-u[1], u[0])
    c = (-290.0 + v[0] * 40, 290.0 + v[1] * 40)
    hull(k, p, c, u, 190.0, 30.0, 8.5, p["black"])
    house(k, p, (c[0] - u[0] * 70, c[1] - u[1] * 70), u, 30.0, 8.5, 14.0)
    for i in range(5):
        q = (c[0] + u[0] * (-36 + i * 27), c[1] + u[1] * (-36 + i * 27))
        slab(k, p["bottom"], q, u, 9.0, 9.0, 8.5, 10.0)
    base = (c[0] - v[0] * 32 + u[0] * 18, c[1] - v[1] * 32 + u[1] * 18)
    slab(k, p["stacker"], base, u, 3.5, 3.5, 0.0, 26.0)
    tip = (c[0] + u[0] * 18, 22.0, c[1] + u[1] * 18)
    beam(k, p["stacker"], (base[0], 23.0, base[1]), tip, 1.1)
    beam(k, p["stacker"], tip, (tip[0], 13.0, tip[2]), 0.8)
    beam(k, p["steel"], (base[0], 36.0, base[1]), tip, 0.25)
    beam(k, p["stacker"], (base[0], 26.0, base[1]), (base[0], 36.0, base[1]), 0.6)
    return k.node("vancouver-sulphur-ship", 4.0, ground=False)


BUILD = {"vancouver-sulphur": sulphur, "vancouver-shipyard": shipyard, "vancouver-sulphur-ship": ship}


if __name__ == "__main__":
    out = sys.argv[1]
    for name in sys.argv[2:]:
        reset()
        export(os.path.join(out, f"{name}.glb"), [BUILD[name]()])

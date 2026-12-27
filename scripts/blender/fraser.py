"""The Fraser docks for City Drive: the river's container terminal: stacks, harbour cranes, a ship.
  python fraser.py OUT id...    ( one id a run; x east, z south of each model's spot in icon-places.js, heading 90; metres )
Shapes from OpenStreetMap; photos looked at only. No names or logos."""
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from bcferries import unit  # noqa: E402
from deltaport import beam, gantry, house, hull, pack, slab  # noqa: E402
from deltaport import paints as port_paints  # noqa: E402
from lib import export, reset  # noqa: E402
from mason import Kit  # noqa: E402

# The mapped stacking blocks: (middle, the way they run, long, wide). The terminal's spot is 49.1820, -122.9150.
BLOCKS = [((154, -392), (0.41, -0.912), 220, 26), ((200, -371), (0.406, -0.914), 220, 35), ((247, -349), (0.406, -0.914), 220, 35), ((342, -570), (0.406, -0.914), 220, 34), ((298, -591), (0.406, -0.914), 220, 35), ((246, -599), (0.409, -0.913), 192, 24), ((204, -604), (0.403, -0.915), 167, 17), ((112, -399), (0.405, -0.914), 172, 17), ((278, -336), (0.409, -0.912), 220, 6), ((301, -336), (0.411, -0.911), 200, 5), ((322, -326), (0.411, -0.912), 200, 5), ((345, -317), (0.411, -0.911), 200, 5), ((369, -306), (0.41, -0.912), 200, 13), ((428, -344), (0.408, -0.913), 78, 18), ((460, -309), (0.408, -0.913), 120, 35), ((531, -468), (0.413, -0.911), 188, 34), ((495, -495), (0.406, -0.914), 210, 18), ((461, -510), (0.405, -0.914), 207, 12), ((437, -521), (0.41, -0.912), 207, 5), ((415, -531), (0.41, -0.912), 207, 5), ((393, -542), (0.41, -0.912), 207, 5), ((372, -551), (0.41, -0.912), 207, 5), ((534, -357), (0.406, -0.914), 332, 29), ((414, -271), (0.913, 0.408), 29, 15)]


def stacks():
    k, p, roll = Kit(), port_paints(), random.Random(9)
    for i, (c, u, long, wide) in enumerate(BLOCKS):
        pack(k, p, roll, c, u, long, max(14, wide - 6), 3, 0.3)
        if i % 5 == 1:
            a = roll.uniform(-long * 0.3, long * 0.3)
            gantry(k, p, (c[0] + u[0] * a, c[1] + u[1] * a), (-u[1], u[0]), wide + 4, 17.0, p["crane_red"])
    return k.node("fraser-stacks", 4.0, ground=False)


RAIL = unit(0.414, -0.91)                                                                    # the quay, up the river
OUT = (-0.91, -0.414)                                                                        # and out over the water


def mobile_crane(k, p, c, swing):
    """A harbour crane on wheels: the tall tower, its cab up it and the long jib out over the ship."""
    u, v = RAIL, OUT
    slab(k, p["black"], c, u, 7.0, 4.0, 0.0, 2.4, True)
    slab(k, p["crane_red"], c, u, 5.0, 3.0, 2.4, 5.0, True)
    beam(k, p["crane"], (c[0], 5.0, c[1]), (c[0], 38.0, c[1]), 1.6, 8)
    slab(k, p["white"], c, u, 3.0, 2.6, 27.0, 31.0, True)
    d = unit(v[0] + u[0] * swing, v[1] + u[1] * swing)
    tip = (c[0] + d[0] * 40.0, 52.0, c[1] + d[1] * 40.0)
    beam(k, p["crane_red"], (c[0] + d[0] * 2, 30.0, c[1] + d[1] * 2), tip, 1.0)
    beam(k, p["steel"], (c[0], 42.0, c[1]), tip, 0.2)
    beam(k, p["crane"], (c[0], 38.0, c[1]), (c[0], 42.0, c[1]), 0.8)
    beam(k, p["steel"], tip, (tip[0], 22.0, tip[2]), 0.15)
    slab(k, p["c_orange"], (tip[0], tip[2]), u, 6.1, 1.3, 19.6, 22.2, True)


def cranes():
    k, p = Kit(), port_paints()
    for t, swing in ((0.18, -0.3), (0.45, 0.2), (0.74, 0.0)):
        c = (6.0 + 290.0 * t - OUT[0] * 4, -300.0 - 620.0 * t - OUT[1] * 4)
        mobile_crane(k, p, c, swing)
    return k.node("fraser-cranes", 4.0, ground=False)


def ship():
    """A container ship at the quay, her boxes stacked high."""
    k, p, roll = Kit(), port_paints(), random.Random(3)
    u = RAIL
    c = (150.0 + OUT[0] * 34, -600.0 + OUT[1] * 34)
    hull(k, p, c, u, 232.0, 32.0, 9.0, p["black"])
    house(k, p, (c[0] - u[0] * 82, c[1] - u[1] * 82), u, 32.0, 9.0, 17.0)
    colours = ["c_red", "c_blue", "c_green", "c_orange", "c_white", "c_grey", "c_navy", "c_rust"]
    v = (-u[1], u[0])
    for i in range(-5, 8):
        for j in range(-2, 3):
            for level in range(roll.randint(1, 4)):
                q = (c[0] + u[0] * (i * 13.0) + v[0] * j * 5.6, c[1] + u[1] * (i * 13.0) + v[1] * j * 5.6)
                slab(k, p[roll.choice(colours)], q, u, 6.1, 2.6, 9.0 + level * 2.6, 11.5 + level * 2.6, True)
    return k.node("fraser-ship", 4.0, ground=False)


BUILD = {"fraser-stacks": stacks, "fraser-cranes": cranes, "fraser-ship": ship}


if __name__ == "__main__":
    out = sys.argv[1]
    for name in sys.argv[2:]:
        reset()
        export(os.path.join(out, f"{name}.glb"), [BUILD[name]()])

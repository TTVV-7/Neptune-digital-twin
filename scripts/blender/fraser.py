"""The Fraser docks and Deep Cove for City Drive: the river's container terminal (stacks, harbour cranes, a ship) and the little boats at the Cove.
  python fraser.py OUT id...    ( one id a run; x east, z south of each model's spot in icon-places.js, heading 90; metres )
Shapes from OpenStreetMap; photos looked at only. No names or logos."""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from bcferries import unit  # noqa: E402
from deltaport import beam, gantry, house, hull, pack, slab  # noqa: E402
from deltaport import paints as port_paints  # noqa: E402
from lib import export, mat, reset  # noqa: E402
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


# Deep Cove's floats, from the map: the long walk and the four fingers off it. Spot: 49.3277, -122.9468.
FLOATS = [[(-131.1, 50.5), (-59.1, 22.6), (-0.7, 1.4), (41.7, -14.8)], [(-76.0, -10.5), (-49.7, 52.4)], [(-45.8, -24.7), (-20.2, 43.9)], [(-17.0, -34.8), (13.1, 30.6)], [(24.9, -58.2), (57.4, 24.1)]]


def boat(k, p, roll, c, u, size):
    """A pleasure boat: a sailing sloop with its mast and boom, or a little motor cruiser."""
    v = (-u[1], u[0])

    def at(a, y, s):
        return (c[0] + u[0] * a * size + v[0] * s * size, y * size, c[1] + u[1] * a * size + v[1] * s * size)
    paint = p[roll.choice(["white", "white", "white", "blue", "red", "teal"])]
    deck = [(-4.2, -1.3), (-4.2, 1.3), (-0.5, 1.6), (2.6, 1.0), (4.6, 0.0), (2.6, -1.0), (-0.5, -1.6)]
    for i in range(len(deck)):
        (a, s), (b, t) = deck[i], deck[(i + 1) % len(deck)]
        k.poly(paint, at(a * 0.9, -0.3, s * 0.6), at(b * 0.9, -0.3, t * 0.6), at(b, 0.9, t), at(a, 0.9, s))
    k.poly(p["deck"], *[at(a * 0.97, 0.9, s * 0.94) for a, s in deck])
    sail = roll.random() < 0.6
    long, high = (1.6, 1.45) if sail else (2.3, 2.1)
    slab(k, p["white"], (at(-0.4, 0, 0)[0], at(-0.4, 0, 0)[2]), u, long * size, 0.85 * size, 0.9 * size, high * size, True)
    if not sail:
        slab(k, p["glass"], (at(0.2, 0, 0)[0], at(0.2, 0, 0)[2]), u, 1.75 * size, 0.88 * size, 1.45 * size, 1.85 * size)
        return
    top = roll.uniform(9.5, 13.0)
    beam(k, p["mast"], at(0.6, 0.9, 0), at(0.6, top, 0), 0.07)
    beam(k, p["mast"], at(0.6, 2.2, 0), at(-3.6, 2.1, 0), 0.06)
    beam(k, p["cover"], at(0.3, 2.35, 0), at(-3.4, 2.25, 0), 0.2 * size, 6)


def cove():
    """The marina: planked floats and the boats tied either side of them, a rack of bright kayaks on the beach float."""
    k, roll = Kit(), random.Random(21)
    p = {"white": mat("dc_white", 0xEFEFEA, 0.6), "blue": mat("dc_blue", 0x27506F, 0.6), "red": mat("dc_red", 0x9C3428, 0.6), "teal": mat("dc_teal", 0x2F7C78, 0.6), "deck": mat("dc_deck", 0xB8B2A4, 0.9),
         "glass": mat("dc_glass", 0x283A46, 0.2, 0.4), "mast": mat("dc_mast", 0xC9CDD0, 0.4, 0.6), "cover": mat("dc_cover", 0x2C5E8A, 0.9), "plank": mat("dc_plank", 0x8D8274, 0.95),
         "steel": mat("dc_steel", 0x50565C, 0.5, 0.5), "k1": mat("dc_k1", 0xE0442E, 0.6), "k2": mat("dc_k2", 0xF2B21C, 0.6), "k3": mat("dc_k3", 0x2E9BC4, 0.6), "k4": mat("dc_k4", 0x5BAE4A, 0.6)}
    for f, line in enumerate(FLOATS):
        for (ax, az), (bx, bz) in zip(line, line[1:]):
            long = math.hypot(bx - ax, bz - az)
            u = ((bx - ax) / long, (bz - az) / long)
            slab(k, p["plank"], ((ax + bx) / 2, (az + bz) / 2), u, long / 2, 1.2, -0.2, 0.5, True)
            if not f:
                continue
            d = 8.0
            while d < long - 3:
                for side in (-1, 1):
                    if roll.random() < 0.8:
                        size = roll.uniform(0.75, 1.0)
                        way = (-u[1] * side, u[0] * side)
                        off = 1.5 + 4.6 * size
                        boat(k, p, roll, (ax + u[0] * d + way[0] * off, az + u[1] * d + way[1] * off), way, size)
                d += roll.uniform(4.6, 6.0)
    for i in range(14):
        x, z = -112.0 + i * 1.5, 43.0 - i * 0.58
        k.ball(p["k%d" % (1 + i % 4)], 1.0, (x, 0.75, z), (0.36, 0.22, 1.7), 8, 5)
    return k.node("cove-boats", 3.0, ground=False)


BUILD = {"fraser-stacks": stacks, "fraser-cranes": cranes, "fraser-ship": ship, "cove-boats": cove}


if __name__ == "__main__":
    out = sys.argv[1]
    for name in sys.argv[2:]:
        reset()
        export(os.path.join(out, f"{name}.glb"), [BUILD[name]()])

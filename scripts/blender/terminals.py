"""Centerm and Vanterm, the container terminals on downtown Vancouver's shore, for City Drive's places built on demand (the listed city draws its own).
  python terminals.py OUT id...    ( one id a run; x east, z south of each model's spot in icon-places.js, heading 90; metres )
Shapes from OpenStreetMap; photos looked at only. No names or logos."""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from deltaport import beam, gantry, house, hull, pack, slab  # noqa: E402
from deltaport import paints as port_paints  # noqa: E402
from lib import export, reset  # noqa: E402
from mason import Kit  # noqa: E402

COLOURS = ["c_red", "c_blue", "c_green", "c_orange", "c_white", "c_grey", "c_navy", "c_rust"]
# Vanterm's mapped stacking blocks: (middle, the way they run, long, wide). Spot: 49.2880, -123.0715.
BLOCKS = [((-210, 111), (0.952, 0.306), 342, 26), ((-209, 69), (0.953, 0.303), 355, 27), ((-183, -21), (0.951, 0.308), 361, 26), ((-193, 10), (0.952, 0.306), 362, 26), ((-201, 40), (0.951, 0.308), 358, 25), ((-228, 139), (0.951, 0.31), 298, 27)]
U = (0.920, 0.391)                                                                           # Centerm's quay runs this way. Spot: 49.2885, -123.0935
W = (-0.391, 0.920)                                                                          # and this is inland of it
QUAY, EAST = (-500.0, -205.0), (127.0, -115.0)                                               # its two lengths of quay


def on(o, a, b):
    return (o[0] + U[0] * a + W[0] * b, o[1] + U[1] * a + W[1] * b)


def quay_crane(k, p, c, u, sea, up=False):
    """A ship-to-shore crane: four legs on the two rails, the girder over them, the boom out over the water (or raised)."""
    def q(a, n, y):
        return (c[0] + u[0] * a + sea[0] * n, y, c[1] + u[1] * a + sea[1] * n)
    for a in (-10.0, 10.0):
        for n in (-11.0, 9.0):
            beam(k, p["crane"], q(a, n, 0.8), q(a, n, 40.0), 1.05)
            slab(k, p["black"], (q(a, n, 0)[0], q(a, n, 0)[2]), sea, 2.4, 1.0, 0.0, 1.6)
        beam(k, p["crane"], q(a, -11, 16.0), q(a, 9, 16.0), 0.7)
        beam(k, p["crane"], q(a, -11, 2.0), q(a, 9, 16.0), 0.5)
    for n in (-11.0, 9.0):
        beam(k, p["crane"], q(-10, n, 16.0), q(10, n, 16.0), 0.7)
        beam(k, p["crane"], q(-10, n, 40.0), q(10, n, 40.0), 0.9)
    for a in (-3.0, 3.0):
        beam(k, p["crane"], q(a, -32, 41.5), q(a, 12, 41.5), 0.9)
        tip = q(a, 30, 90.0) if up else q(a, 58, 42.0)
        beam(k, p["crane_red"], q(a, 12, 41.5), tip, 0.85)
        beam(k, p["crane"], q(a, 7, 41.5), q(a * 0.4, 1, 66.0), 0.7)
        beam(k, p["crane"], q(a, -7, 41.5), q(a * 0.4, 1, 66.0), 0.55)
        beam(k, p["steel"], q(a * 0.4, 1, 66.0), q(a, -30, 42.5), 0.2)
        if not up:
            for reach in (32, 54):
                beam(k, p["steel"], q(a * 0.4, 1, 66.0), q(a, reach, 42.5), 0.2)
    slab(k, p["white"], (q(0, -24, 0)[0], q(0, -24, 0)[2]), sea, 7.0, 5.0, 42.2, 48.0, True)


def ship(k, p, roll, c, u, long, beamw):
    hull(k, p, c, u, long, beamw, 10.0, p["black"])
    house(k, p, (c[0] - u[0] * long * 0.34, c[1] - u[1] * long * 0.34), u, beamw, 10.0, 17.0)
    v = (-u[1], u[0])
    half = int((beamw - 5) / 5.4 / 2)
    i = -long * 0.24
    while i < long * 0.36:
        for j in range(-half, half + 1):
            for level in range(roll.randint(1, 4)):
                q = (c[0] + u[0] * i + v[0] * j * 5.4, c[1] + u[1] * i + v[1] * j * 5.4)
                slab(k, p[roll.choice(COLOURS)], q, u, 6.1, 2.5, 10.0 + level * 2.6, 12.5 + level * 2.6, True)
        i += 13.0


def centerm_yard():
    k, p, roll = Kit(), port_paints(), random.Random(17)
    rows = [(QUAY, a, b, 135.0) for b in (48.0, 72.0, 96.0, 120.0, 144.0, 168.0) for a in (125.0, 275.0, 425.0, 570.0)] + [(EAST, a, b, 110.0) for b in (34.0, 58.0, 82.0, 106.0, 130.0, 154.0, 178.0) for a in (80.0, 205.0, 320.0) if not (b > 120 and a > 300)]
    for i, (o, a, b, long) in enumerate(rows):
        pack(k, p, roll, on(o, a, b), U, long - 14, 18, 4, 0.08)
        if i % 6 == 2:
            gantry(k, p, on(o, a + roll.uniform(-40, 40), b), W, 28, 18.0, p["crane_red"])
    return k.node("centerm-yard", 4.0, ground=False)


def centerm_quay():
    k, p, roll = Kit(), port_paints(), random.Random(4)
    sea = (-W[0], -W[1])
    for o, a, up in ((QUAY, 130.0, False), (QUAY, 235.0, False), (QUAY, 340.0, False), (QUAY, 530.0, True), (EAST, 140.0, False), (EAST, 270.0, True)):
        quay_crane(k, p, on(o, a, 16.0), U, sea, up)
    ship(k, p, roll, on(QUAY, 250.0, -22.0), U, 270.0, 38.0)
    ship(k, p, roll, on(EAST, 190.0, -20.0), U, 210.0, 32.0)
    return k.node("centerm-quay", 4.0, ground=False)


def vanterm_yard():
    k, p, roll = Kit(), port_paints(), random.Random(23)
    for i, (c, u, long, wide) in enumerate(BLOCKS):
        pack(k, p, roll, c, u, long - 16, wide - 6, 3, 0.2)
        if i % 2 == 0:
            a = roll.uniform(-long * 0.3, long * 0.3)
            gantry(k, p, (c[0] + u[0] * a, c[1] + u[1] * a), (-u[1], u[0]), wide + 6, 18.0, p["crane_red"])
    return k.node("vanterm-yard", 4.0, ground=False)


def vanterm_quay():
    k, p, roll = Kit(), port_paints(), random.Random(31)
    u, sea, c = (0.952, 0.306), (0.306, -0.952), (-173.0, -81.0)
    for a, up in ((-230.0, False), (-120.0, False), (-10.0, False), (130.0, False), (240.0, True)):
        quay_crane(k, p, (c[0] + u[0] * a, c[1] + u[1] * a), u, sea, up)
    ship(k, p, roll, (c[0] - u[0] * 100 + sea[0] * 41, c[1] - u[1] * 100 + sea[1] * 41), u, 280.0, 40.0)
    return k.node("vanterm-quay", 4.0, ground=False)


BUILD = {"centerm-yard": centerm_yard, "centerm-quay": centerm_quay, "vanterm-yard": vanterm_yard, "vanterm-quay": vanterm_quay}


if __name__ == "__main__":
    out = sys.argv[1]
    for name in sys.argv[2:]:
        reset()
        export(os.path.join(out, f"{name}.glb"), [BUILD[name]()])

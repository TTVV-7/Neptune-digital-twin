"""West Vancouver's waterfront for City Drive: Point Atkinson's lighthouse on its rock, and Horseshoe Bay's ferries and marina.
  python westvan.py OUT id...    ( one id a run; x east, z south of the place's own middle; metres; icon-places.js with heading 90 )
Shapes and berths from OpenStreetMap; photos looked at only."""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from bcferries import ferry, unit  # noqa: E402
from bcferries import paints as ferry_paints  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit  # noqa: E402
from steveston import boat  # noqa: E402
from steveston import paints as boat_paints  # noqa: E402


def ring(r, y, n=6, turn=0.0):
    return [(math.cos(TAU * i / n + turn) * r, y, math.sin(TAU * i / n + turn) * r) for i in range(n)]


def drum(k, m, r0, r1, y0, y1, n=6, lid=True):
    a, b = ring(r0, y0, n), ring(r1, y1, n)
    for i in range(n):
        j = (i + 1) % n
        k.poly(m, a[i], b[i], b[j], a[j])
    if lid:
        k.poly(m, *b[::-1])


def lighthouse():
    """The tower of 1912: six-sided, white, buttressed, its lantern red; the keeper's white house under a red roof; on bare granite."""
    k, roll = Kit(), random.Random(3)
    p = {"white": mat("wv_white", 0xF0EFEA, 0.85), "red": mat("wv_red", 0xB3261E, 0.6), "glass": mat("wv_glass", 0x35474F, 0.2, 0.5), "rock": mat("wv_rock", 0x9A8F83, 0.98),
         "rock2": mat("wv_rock2", 0x857A70, 0.98), "iron": mat("wv_iron", 0x22252A, 0.5, 0.5)}
    for cx, cz, r, h in ((0, 0, 11, 2.6), (-9, 5, 8, 1.8), (8, 7, 7, 1.4), (-4, 12, 6, 1.0), (12, -3, 6, 1.6), (-13, -4, 5, 1.2), (2, -10, 7, 1.7), (16, 8, 5, 0.9)):
        n = 11
        rows = []
        for y, s in ((-3.0, 1.15), (h * 0.35, 1.0), (h * 0.8, 0.72), (h, 0.34)):
            rows.append([(cx + math.cos(TAU * i / n) * r * s * roll.uniform(0.75, 1.2), y + roll.uniform(-0.25, 0.25), cz + math.sin(TAU * i / n) * r * s * roll.uniform(0.75, 1.2)) for i in range(n)])
        for a, b in zip(rows, rows[1:]):
            for i in range(n):
                j = (i + 1) % n
                m = p["rock2"] if roll.random() < 0.35 else p["rock"]
                k.poly(m, a[i], b[i], b[j])
                k.poly(m, a[i], b[j], a[j])
        k.poly(p["rock"], *rows[-1][::-1])
    drum(k, p["white"], 3.6, 3.1, 2.0, 4.6)
    drum(k, p["white"], 2.9, 2.2, 4.6, 17.5)
    for i in range(6):                                                                       # the buttresses up each corner
        a = TAU * i / 6
        k.pipe(p["white"], [(math.cos(a) * 3.9, 2.0, math.sin(a) * 3.9), (math.cos(a) * 2.35, 16.8, math.sin(a) * 2.35)], 0.3, 4)
    for y in (6.5, 10.0, 13.5):
        k.box(p["glass"], (0.55, 1.0, 0.2), (0.0, y, 2.55 - (y - 6.5) * 0.047))
    drum(k, p["white"], 3.1, 3.1, 17.5, 18.3)
    for x, y, z in ring(3.0, 18.3, 12):
        k.pipe(p["red"], [(x, y, z), (x, y + 1.0, z)], 0.05, 4)
    rail = ring(3.0, 19.3, 12)
    k.pipe(p["red"], rail + [rail[0]], 0.07, 4)
    drum(k, p["red"], 2.0, 2.0, 18.3, 19.2, 8)
    drum(k, p["glass"], 1.9, 1.9, 19.2, 21.2, 8, False)
    for x, y, z in ring(1.92, 19.2, 8):
        k.pipe(p["red"], [(x, y, z), (x, y + 2.0, z)], 0.07, 4)
    drum(k, p["red"], 2.3, 0.35, 21.2, 23.0, 8)
    k.ball(p["red"], 0.45, (0.0, 23.3, 0.0), (1, 1, 1), 8, 6)
    k.pipe(p["iron"], [(0, 23.5, 0), (0, 25.0, 0)], 0.06, 4)
    # the house below, to the east
    x0, x1, z0, z1, y0, y1 = 8.0, 19.0, -2.0, 5.0, 1.2, 4.6
    k.box(p["white"], (x1 - x0, y1 - y0, z1 - z0), ((x0 + x1) / 2, y0, (z0 + z1) / 2))
    m = (z0 + z1) / 2
    k.poly(p["red"], (x0 - 0.5, y1 - 0.1, z0 - 0.6), (x1 + 0.5, y1 - 0.1, z0 - 0.6), (x1 + 0.5, y1 + 2.4, m), (x0 - 0.5, y1 + 2.4, m))
    k.poly(p["red"], (x1 + 0.5, y1 - 0.1, z1 + 0.6), (x0 - 0.5, y1 - 0.1, z1 + 0.6), (x0 - 0.5, y1 + 2.4, m), (x1 + 0.5, y1 + 2.4, m))
    for x in (x0, x1):
        k.poly(p["white"], (x, y1, z0), (x, y1, z1), (x, y1 + 2.3, m))
    for x in (10.0, 13.0, 16.5):
        for z in (z0 - 0.04, z1 + 0.04):
            k.box(p["glass"], (1.0, 1.2, 0.1), (x, 2.4, z))
    k.pipe(p["iron"], [(21.0, 0.5, 6.0), (21.0, 12.0, 6.0)], 0.1, 5)
    return k.node("point-atkinson", 2.5, ground=False)


# the marina's floats: from, to (m from 49.3760, -123.2730)
FLOATS = [((-127, -167), (-63, -48)), ((-110, -195), (-42, -70)), ((-92, -230), (-23, -85)), ((-68, 20), (7, 77)), ((-43, 5), (29, 60)),
          ((-159, -42), (-135, -3)), ((-139, -47), (-118, -12)), ((-118, -55), (-100, -23)), ((-101, -69), (-81, -37))]


def bay():
    """Two ferries in at the ramps, and the marina's boats along its floats. Origin: 49.3760, -123.2730."""
    k, p, q, roll = Kit(), ferry_paints(), boat_paints(), random.Random(17)
    ferry(k, p, (67.0, -12.0), unit(0.0, -1.0), 135.0, 25.0)
    ferry(k, p, (153.0, -66.0), unit(0.18, -0.98), 128.0, 24.0)
    for (ax, az), (bx, bz) in FLOATS:
        dx, dz = bx - ax, bz - az
        long = math.hypot(dx, dz)
        ux, uz = dx / long, dz / long
        wx, wz = -uz * 1.0, ux * 1.0
        k.poly(q["deck"], (ax - wx, 0.5, az - wz), (ax + wx, 0.5, az + wz), (bx + wx, 0.5, bz + wz), (bx - wx, 0.5, bz - wz))
        for side in (-1, 1):
            d = 6.0
            while d < long - 4:
                size = roll.uniform(0.5, 0.66)
                if roll.random() < 0.8:
                    off = side * (1.2 + 2.3 * size)
                    boat(k, q, roll, ax + ux * d - uz * off, az + uz * d + ux * off, -uz * side, ux * side, size)
                d += 8.2
    return k.node("horseshoe-bay", 3.0, ground=False)


BUILD = {"point-atkinson": lighthouse, "horseshoe-bay": bay}


if __name__ == "__main__":
    out = sys.argv[1]
    for name in sys.argv[2:]:
        reset()
        export(os.path.join(out, f"{name}.glb"), [BUILD[name]()])

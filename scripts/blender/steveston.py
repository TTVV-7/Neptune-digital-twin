"""Steveston's waterfront for City Drive: the Gulf of Georgia Cannery on its pilings, and the fishing fleet at Fisherman's Wharf.
  python steveston.py OUT id...    ( one id a run; x east, z south; metres; icon-places.js with heading 90 )
Shapes from the mapped outline and the floats (OpenStreetMap); photos looked at only."""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import cube, wall  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import Kit  # noqa: E402
from paris import facing  # noqa: E402
from rome import letters  # noqa: E402


def paints():
    return {
        "white": mat("sv_white", 0xEFEDE4, 0.85), "red": mat("sv_red", 0x8E2F27, 0.8), "roof": mat("sv_roof", 0x777C7F, 0.6, 0.35), "rust": mat("sv_rust", 0x7A5140, 0.85),
        "glass": mat("sv_glass", 0x27343C, 0.25, 0.4), "timber": mat("sv_timber", 0x43352A, 0.95), "iron": mat("sv_iron", 0x22252A, 0.5, 0.5), "deck": mat("sv_deck", 0x8C7A62, 0.9),
        "blue": mat("sv_blue", 0x1F4668, 0.6), "green": mat("sv_green", 0x23584A, 0.6), "black": mat("sv_black", 0x17191B, 0.6), "maroon": mat("sv_maroon", 0x6C2320, 0.6),
        "grey": mat("sv_grey", 0x8C9296, 0.7), "orange": mat("sv_orange", 0xE56A1E, 0.6), "net": mat("sv_net", 0x2F5B50, 0.95),
    }


def shed(k, p, x0, x1, z0, z1, eave, ridge, along="z", roof="roof"):
    """A white clapboard shed with a gabled metal roof; the ridge runs along `along`."""
    cube(k, p["white"], x0, x1, z0, z1, -0.3, eave, 2.5)
    o = 0.6
    if along == "z":
        m = (x0 + x1) / 2
        k.poly(p[roof], (x0 - o, eave - 0.1, z0 - o), (x0 - o, eave - 0.1, z1 + o), (m, ridge, z1 + o), (m, ridge, z0 - o))
        k.poly(p[roof], (x1 + o, eave - 0.1, z1 + o), (x1 + o, eave - 0.1, z0 - o), (m, ridge, z0 - o), (m, ridge, z1 + o))
        for z in (z0, z1):
            k.poly(p["white"], (x0, eave, z), (x1, eave, z), (m, ridge - 0.15, z))
            for x in (x0, x1):
                k.pipe(p["red"], [(x + (o if x == x1 else -o), eave - 0.12, z + (o if z == z1 else -o)), (m, ridge + 0.02, z + (o if z == z1 else -o))], 0.16, 4)
    else:
        m = (z0 + z1) / 2
        k.poly(p[roof], (x0 - o, eave - 0.1, z0 - o), (x1 + o, eave - 0.1, z0 - o), (x1 + o, ridge, m), (x0 - o, ridge, m))
        k.poly(p[roof], (x1 + o, eave - 0.1, z1 + o), (x0 - o, eave - 0.1, z1 + o), (x0 - o, ridge, m), (x1 + o, ridge, m))
        for x in (x0, x1):
            k.poly(p["white"], (x, eave, z0), (x, eave, z1), (x, ridge - 0.15, m))


def windows(k, p, face, a, b, ys, step=3.6, w=1.3, h=1.3):
    x = a + step / 2
    while x + w / 2 < b:
        for y in ys:
            wall(k, p["red"], face, x - w / 2 - 0.14, x + w / 2 + 0.14, y - 0.14, y + h + 0.14, 0.05)
            wall(k, p["glass"], face, x - w / 2, x + w / 2, y, y + h, 0.09)
            k.pipe(p["white"], [face(x, y, 0.13), face(x, y + h, 0.13)], 0.04, 4)
        x += step


def cannery():
    k, p = Kit(), paints()
    shed(k, p, -38.0, -10.0, -54.5, 27.6, 7.6, 13.0)                                           # the great shed, its gable to the river
    shed(k, p, -10.0, 8.0, -54.5, 25.6, 6.2, 9.8, roof="rust")
    shed(k, p, 8.0, 34.0, -2.0, 11.0, 4.6, 7.4, "x")
    shed(k, p, 8.0, 14.0, -16.0, -2.0, 3.8, 5.6, "z", "rust")
    south, east, west = facing(-24.0, 27.6, 0, 1), facing(34.0, 4.5, 1, 0), facing(-38.0, -13.5, -1, 0)
    windows(k, p, south, -13.0, 13.0, (1.2, 4.4))
    windows(k, p, facing(-1.0, 25.6, 0, 1), -8.0, 8.0, (1.2, 3.9))
    windows(k, p, facing(-24.0, -54.5, 0, -1), -13.0, 13.0, (1.2, 4.4))
    windows(k, p, west, -39.0, 39.0, (1.2, 4.4), 4.4)
    windows(k, p, east, -6.0, 6.0, (1.4,))
    windows(k, p, facing(21.0, 11.0, 0, 1), -12.0, 12.0, (1.4,))
    windows(k, p, facing(21.0, -2.0, 0, -1), -6.0, 12.0, (1.4,))
    for y, size, words in ((9.2, 1.05, "GULF OF GEORGIA"), (7.8, 1.05, "CANNERY")):
        letters(k, p["red"], facing(-24.0, 27.75, 0, 1), words, 0, y, size, 0.06, wide=17)
    wall(k, p["red"], facing(-24.0, 27.6, 0, 1), -2.0, 2.0, 0.0, 3.1, 0.12)                     # the big door on the river side
    for x in (-30.0, -20.0, -14.0):                                                            # vents along the ridge and stacks
        k.box(p["white"], (2.2, 1.3, 3.0), (-24.0, 13.0, x))
        k.box(p["roof"], (2.8, 0.25, 3.6), (-24.0, 14.3, x))
    for x, z in ((3.0, -30.0), (5.0, -36.0)):
        k.pipe(p["iron"], [(x, 7.0, z), (x, 14.5, z)], 0.35, 8)
    # the wharf it stands on: a plank deck along the water, on rows of black pilings
    cube(k, p["deck"], -40.0, 12.0, 27.6, 33.0, -0.55, -0.15, 2.0)
    x = -39.5
    while x <= 11.6:
        for z in (28.6, 32.6):
            k.pipe(p["timber"], [(x, -5.0, z), (x, -0.2, z)], 0.22, 6)
        x += 2.8
    for z in (32.9,):
        k.pipe(p["timber"], [(-40.0, -1.4, z), (12.0, -1.4, z)], 0.16, 4)
        k.pipe(p["iron"], [(-40.0, 0.95, z), (12.0, 0.95, z)], 0.05, 4)
        x = -40.0
        while x <= 12.0:
            k.pipe(p["iron"], [(x, -0.15, z), (x, 0.95, z)], 0.04, 4)
            x += 2.6
    return k.node("steveston-cannery", 3.0, ground=False)


def boat(k, p, roll, cx, cz, ux, uz, size):
    """A west-coast fishboat lying along (ux, uz): hull, wheelhouse, mast and the two tall trolling poles or the seiner's boom."""
    vx, vz = -uz, ux

    def at(a, y, s):
        return (cx + ux * a * size + vx * s * size, y * size, cz + uz * a * size + vz * s * size)
    hull = p[roll.choice(["white", "white", "blue", "maroon", "green", "black", "grey"])]
    deck = [(-7.0, -1.9), (-7.0, 1.9), (-2.0, 2.3), (3.5, 1.9), (7.4, 0.0), (3.5, -1.9), (-2.0, -2.3)]
    low = [(a * 0.93, s * 0.72) for a, s in deck]
    sheer = [1.25 if a < 0 else 1.25 + 0.14 * a for a, _ in deck]
    for i in range(len(deck)):
        j = (i + 1) % len(deck)
        (a, s), (b, t), (la, ls), (lb, lt) = deck[i], deck[j], low[i], low[j]
        k.poly(hull, at(la, -0.5, ls), at(lb, -0.5, lt), at(b, sheer[j], t), at(a, sheer[i], s))
        k.pipe(p["white" if hull is not p["white"] else "red"], [at(a, sheer[i], s), at(b, sheer[j], t)], 0.09 * size, 4)
    k.poly(p["deck"], *[at(a * 0.97, 1.05, s * 0.95) for a, s in deck])

    def box(m, a0, a1, s0, y0, y1):
        c = [at(a0, y0, -s0), at(a1, y0, -s0), at(a1, y0, s0), at(a0, y0, s0)]
        t = [at(a0, y1, -s0), at(a1, y1, -s0), at(a1, y1, s0), at(a0, y1, s0)]
        for i in range(4):
            j = (i + 1) % 4
            k.poly(m, c[i], c[j], t[j], t[i])
        k.poly(m, *t)
    front = roll.uniform(2.6, 4.2)
    box(p["white"], front - 3.6, front, 1.45, 1.05, 3.1)
    box(p["glass"], front - 2.6, front + 0.06, 1.48, 2.2, 2.75)
    box(p["white"], front - 2.9, front - 0.6, 1.0, 3.1, 3.9)
    mast = front - 3.0
    top = roll.uniform(8.5, 11.5)
    k.pipe(p["grey"], [at(mast, 3.0, 0), at(mast, top, 0)], 0.1 * size, 5)
    k.pipe(p["grey"], [at(mast, top * 0.75, -1.2), at(mast, top * 0.75, 1.2)], 0.05 * size, 4)
    k.pipe(p["iron"], [at(mast, top, 0), at(6.8, 1.9, 0)], 0.025 * size, 3)
    if roll.random() < 0.55:                                                                   # trolling poles, stowed upright and leaning out
        for side in (-1, 1):
            k.pipe(p["white"], [at(mast + 0.3, 1.2, side * 1.6), at(mast - 0.6, top + 1.5, side * 2.6)], 0.08 * size, 4)
            k.pipe(p["iron"], [at(mast, top, 0), at(mast - 0.6, top + 1.5, side * 2.6)], 0.02 * size, 3)
    else:                                                                                      # a seiner: boom aft, net heaped, floats
        k.pipe(p["grey"], [at(mast, 3.4, 0), at(-6.0, 6.0, 0)], 0.09 * size, 5)
        k.ball(p["net"], 1.1 * size, at(-5.0, 1.5, 0), (1.3, 0.55, 1.2), 8, 5)
        for i in range(5):
            k.ball(p["orange"], 0.33 * size, at(-6.2 + i * 0.35, 2.0 + 0.1 * (i % 2), -0.9 + i * 0.45), (1, 1, 1), 6, 4)
    for side in (-1, 1):
        k.ball(p["orange"], 0.28 * size, at(-3.0, 0.55, side * 2.35), (1, 1.2, 1), 6, 4)


def boats():
    """Boats tied along both sides of the floats, and a pile at each float's end. Origin: 49.1234, -123.1855."""
    k, p, roll = Kit(), paints(), random.Random(11)
    floats = [((15.6, -21.1), (-87.9, -45.3)), ((27.4, 26.6), (-98.0, -2.9)), ((9.7, 66.6), (-87.1, 44.2))]
    for (ax, az), (bx, bz) in floats:
        dx, dz = bx - ax, bz - az
        length = math.hypot(dx, dz)
        ux, uz = dx / length, dz / length
        wx, wz = -uz * 1.5, ux * 1.5                                                           # the float itself: planks a step over the water
        a, b, c, d_ = (ax + wx, az + wz), (bx + wx, bz + wz), (bx - wx, bz - wz), (ax - wx, az - wz)
        k.poly(p["deck"], *[(x, 0.55, z) for x, z in (d_, c, b, a)])
        for m, n in ((a, b), (b, c), (c, d_), (d_, a)):
            k.poly(p["timber"], (m[0], -0.3, m[1]), (n[0], -0.3, n[1]), (n[0], 0.55, n[1]), (m[0], 0.55, m[1]))
        for side in (-1, 1):
            d = 9.0
            while d < length - 8:
                size = roll.uniform(0.8, 1.08)
                if roll.random() < 0.82:
                    off = side * (2.0 + 2.3 * size + 0.4)
                    boat(k, p, roll, ax + ux * d - uz * off, az + uz * d + ux * off, ux * side, uz * side, size)
                d += roll.uniform(15.5, 18.0)
        d = 0.0
        while d <= length:
            x, z = ax + ux * d - uz * 1.9, az + uz * d + ux * 1.9
            k.pipe(p["timber"], [(x, -4.0, z), (x, 4.2, z)], 0.22, 6)
            k.pipe(p["white"], [(x, 4.2, z), (x, 4.6, z)], 0.24, 6, 0.02)
            d += 20.0
    return k.node("steveston-boats", 3.0, ground=False)


BUILD = {"steveston-cannery": cannery, "steveston-boats": boats}


if __name__ == "__main__":
    out = sys.argv[1]
    for name in sys.argv[2:]:
        reset()
        export(os.path.join(out, f"{name}.glb"), [BUILD[name]()])

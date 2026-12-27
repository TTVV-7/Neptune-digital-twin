"""Steveston's waterfront for City Drive: the Gulf of Georgia Cannery on its pilings.
  python steveston.py OUT id...    ( one id a run; x east, z south; metres; icon-places.js with heading 90 )
Shapes from the mapped outline and the floats (OpenStreetMap); photos looked at only."""
import os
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


BUILD = {"steveston-cannery": cannery}


if __name__ == "__main__":
    out = sys.argv[1]
    for name in sys.argv[2:]:
        reset()
        export(os.path.join(out, f"{name}.glb"), [BUILD[name]()])

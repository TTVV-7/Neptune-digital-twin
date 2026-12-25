"""Coal Harbour for City Drive: the floatplane docks with their planes, and the floating fuel station.
  python coalharbour.py OUT id...    ( x east, z south, metres from 49.2899, -123.1180; heading 90 in icon-places.js )
Dock shapes from OpenStreetMap; photos looked at only. Made-up liveries, no lettering."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from lib import export, mat, reset  # noqa: E402
from mason import Kit  # noqa: E402

# ( east, north )
DOCK = [(135, 132), (120, 134), (105, 51), (89, 53), (54, 72), (67, 144), (52, 147), (40, 84), (-14, 96), (-2, 155), (-17, 158), (-40, 46), (-21, 43), (-11, 55),
        (-8, 70), (2, 68), (3, 78), (-11, 81), (-14, 91), (36, 81), (39, 75), (79, 49), (116, 43), (114, 31), (117, 30), (120, 45)]
FUEL = [(-34, 510), (2, 511), (0, 530), (-34, 528), (-45, 529), (-45, 513), (-34, 513)]


def deck(k, ring, top, m, side):
    k.poly(m, *[(x, top, -n) for x, n in ring])
    for i, (ax, an) in enumerate(ring):
        bx, bn = ring[(i + 1) % len(ring)]
        k.poly(side, (ax, -0.6, -an), (bx, -0.6, -bn), (bx, top, -bn), (ax, top, -an))


def plane(k, p, x, n, bearing, band):
    """A floatplane, its nose pointing `bearing` degrees from north, sitting on the water at ( x, n )."""
    a = math.radians(bearing)
    f, r = (math.sin(a), math.cos(a)), (math.cos(a), -math.sin(a))

    def at(u, v, y):
        return (x + f[0] * u + r[0] * v, y, -(n + f[1] * u + r[1] * v))

    for v in (-2.1, 2.1):
        k.pipe(p["float"], [at(-4.6, v, 0.45), at(-3.6, v, 0.4), at(3.0, v, 0.4), at(4.4, v, 0.75)], [0.15, 0.5, 0.5, 0.12], 8)
        for u in (-1.0, 1.8):
            k.pipe(p["steel"], [at(u, v, 0.7), at(u, v * 0.4, 2.2)], 0.09, 4)
        k.pipe(p["steel"], [at(0.6, v * 0.5, 2.4), at(0.6, v * 2.1, 4.1)], 0.08, 4)
    k.pipe(p["body"], [at(-6.6, 0, 3.4), at(-2.5, 0, 2.95), at(1.0, 0, 2.95), at(3.4, 0, 2.85), at(4.6, 0, 2.75)], [0.18, 0.95, 1.1, 0.8, 0.45], 10)
    for v in (-1.08, 1.08):
        k.pipe(p[band], [at(-4.4, v * 0.55, 3.0), at(-2.2, v, 2.8), at(2.6, v * 0.9, 2.75)], 0.16, 4)
        k.pipe(p["glass"], [at(-1.6, v * 0.93, 3.45), at(2.0, v * 0.82, 3.45)], 0.24, 4)
    k.pipe(p["glass"], [at(2.2, -0.55, 3.6), at(2.2, 0.55, 3.6)], 0.3, 4)

    def slab(m, pts, thick):
        top = [at(u, v, y + thick) for u, v, y in pts]
        low = [at(u, v, y) for u, v, y in pts]
        k.poly(m, *top)
        k.poly(m, *low[::-1])
        for i in range(len(pts)):
            j = (i + 1) % len(pts)
            k.poly(m, low[i], low[j], top[j], top[i])

    slab(p["body"], [(1.7, -8.4, 4.05), (1.7, 8.4, 4.05), (-0.3, 8.4, 4.05), (-0.3, -8.4, 4.05)], 0.22)
    for v in (-7.7, 7.7):
        slab(p[band], [(1.75, v - 0.7, 4.04), (1.75, v + 0.7, 4.04), (-0.35, v + 0.7, 4.04), (-0.35, v - 0.7, 4.04)], 0.26)
    slab(p["body"], [(-5.2, -3.0, 3.5), (-5.2, 3.0, 3.5), (-6.6, 3.0, 3.5), (-6.6, -3.0, 3.5)], 0.14)
    for v in (-0.06, 0.06):
        fin = [at(-4.6, v, 3.5), at(-5.9, v, 5.6), at(-6.8, v, 5.6), at(-6.7, v, 3.5)]
        k.poly(p[band], *(fin if v > 0 else fin[::-1]))
    k.pipe(p["steel"], [at(4.6, 0, 2.75), at(5.05, 0, 2.75)], [0.3, 0.05], 8)
    k.pipe(p["dark"], [at(4.8, -0.1, 1.55), at(4.8, 0.1, 3.95)], 0.09, 4)


def parts():
    return {"wood": mat("ch_deck", 0x8F8578, 0.95), "side": mat("ch_side", 0x4B4640, 0.95), "body": mat("ch_white", 0xEEF0F1, 0.4, 0.2),
            "float": mat("ch_float", 0xC9CDD0, 0.45, 0.5), "steel": mat("ch_steel", 0x6F767C, 0.5, 0.6), "dark": mat("ch_dark", 0x25282B, 0.6),
            "glass": mat("ch_glass", 0x2D3A46, 0.2, 0.4), "yellow": mat("ch_yellow", 0xE3B12C, 0.5), "red": mat("ch_red", 0xB8332B, 0.55),
            "blue": mat("ch_blue", 0x2C5C94, 0.5), "roof": mat("ch_roof", 0x3F5F55, 0.6)}


def floatplanes():
    k, p = Kit(), parts()
    deck(k, DOCK, 0.55, p["wood"], p["side"])
    for x, n, bearing, band in ((-44, 66, 280, "yellow"), (-40, 92, 282, "blue"), (-34, 118, 278, "yellow"), (-29, 142, 281, "red"),
                                (15, 112, 90, "yellow"), (19, 138, 93, "blue"), (80, 98, 270, "red"), (84, 124, 272, "yellow"),
                                (136, 56, 98, "blue"), (141, 82, 100, "yellow"), (146, 110, 97, "red")):
        plane(k, p, x, n, bearing, band)
    # the waiting room on the dock
    k.box(p["body"], (18.0, 3.6, 7.0), (19.0, 0.55, -78.0))
    k.box(p["glass"], (18.2, 1.5, 7.2), (19.0, 1.5, -78.0))
    k.box(p["roof"], (20.0, 0.45, 8.6), (19.0, 4.15, -78.0))
    return k.node("coal-floatplanes", 3.0, ground=False)


def fuel():
    k, p = Kit(), parts()
    deck(k, FUEL, 0.6, p["wood"], p["side"])
    k.box(p["body"], (10.0, 3.2, 7.0), (-24.0, 0.6, -520.0))
    k.box(p["glass"], (10.2, 1.4, 7.2), (-24.0, 1.6, -520.0))
    k.box(p["red"], (10.8, 0.6, 7.8), (-24.0, 3.8, -520.0))
    for x in (-15.0, -3.0):
        for z in (-515.0, -525.0):
            k.pipe(p["steel"], [(x, 0.6, z), (x, 4.6, z)], 0.14, 6)
    k.box(p["body"], (15.0, 0.55, 12.6), (-9.0, 4.6, -520.0))
    k.box(p["blue"], (15.2, 0.25, 12.8), (-9.0, 4.75, -520.0))
    for x in (-12.0, -6.0):
        k.box(p["red"], (0.7, 1.7, 0.5), (x, 0.6, -520.0))
    for x in (-40.0, -28.0, -16.0, -4.0):
        for z in (-529.5, -510.0):
            k.pipe(p["dark"], [(x, 0.0, z), (x, 2.0, z)], 0.3, 6)
    return k.node("coal-fuel", 3.0, ground=False)


if __name__ == "__main__":
    out = sys.argv[1]
    for name in sys.argv[2:]:
        reset()
        made = {"coal-floatplanes": floatplanes, "coal-fuel": fuel}[name]()
        export(os.path.join(out, name + ".glb"), [made])

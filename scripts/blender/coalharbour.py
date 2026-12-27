"""Coal Harbour for City Drive: the floating fuel station ( the seaplane docks are in floatplanes.py ).
  python coalharbour.py OUT id...    ( x east, z south, metres from 49.2899, -123.1180; heading 90 in icon-places.js )
Dock shapes from OpenStreetMap; photos looked at only. Made-up liveries, no lettering."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from lib import export, mat, reset  # noqa: E402
from mason import Kit  # noqa: E402

# ( east, north )
FUEL = [(-34, 510), (2, 511), (0, 530), (-34, 528), (-45, 529), (-45, 513), (-34, 513)]


def deck(k, ring, top, m, side):
    k.poly(m, *[(x, top, -n) for x, n in ring])
    for i, (ax, an) in enumerate(ring):
        bx, bn = ring[(i + 1) % len(ring)]
        k.poly(side, (ax, -0.6, -an), (bx, -0.6, -bn), (bx, top, -bn), (ax, top, -an))


def parts():
    return {"wood": mat("ch_deck", 0x8F8578, 0.95), "side": mat("ch_side", 0x4B4640, 0.95), "body": mat("ch_white", 0xEEF0F1, 0.4, 0.2),
            "float": mat("ch_float", 0xC9CDD0, 0.45, 0.5), "steel": mat("ch_steel", 0x6F767C, 0.5, 0.6), "dark": mat("ch_dark", 0x25282B, 0.6),
            "glass": mat("ch_glass", 0x2D3A46, 0.2, 0.4), "yellow": mat("ch_yellow", 0xE3B12C, 0.5), "red": mat("ch_red", 0xB8332B, 0.55),
            "blue": mat("ch_blue", 0x2C5C94, 0.5), "roof": mat("ch_roof", 0x3F5F55, 0.6)}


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
        made = {"coal-fuel": fuel}[name]()
        export(os.path.join(out, name + ".glb"), [made])

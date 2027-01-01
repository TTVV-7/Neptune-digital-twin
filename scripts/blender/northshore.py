"""The North Shore's port for City Drive: the shipyard's great gantry (the sulphur terminal is sulphur.py's).
  python northshore.py OUT id...    ( one id a run; x east, z south of 49.3115, -123.1130; metres; icon-places.js with heading 90 )
Shapes from OpenStreetMap; photos looked at only. No names or logos."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from dockparts import beam, house, hull, slab  # noqa: E402
from dockparts import paints as port_paints  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import Kit  # noqa: E402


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


BUILD = {"vancouver-shipyard": shipyard}


if __name__ == "__main__":
    out = sys.argv[1]
    for name in sys.argv[2:]:
        reset()
        export(os.path.join(out, f"{name}.glb"), [BUILD[name]()])

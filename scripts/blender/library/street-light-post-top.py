"""Decorative post-top street light, modelled in Blender for the library (npm run blender-model --
street-light-post-top).

A traditional cast lamp post on a round concrete footing collar: the fluted base with its
mouldings and an access door, the tapered shaft with its collars, the ladder bar under the lantern,
and an acorn lantern on its fitter (a ribbed bowl, the glass acorn with the lamp inside, a crown
cap and finial). Painted black, as town centres have them.

    ~/.venvs/bpy/bin/python scripts/blender/library/street-light-post-top.py OUT_DIR
"""
import math
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import bpy  # noqa: E402
from lib import bar, cylinder, lathe, library_item, mat, node, rbox, reset, sphere  # noqa: E402

ITEM = dict(
    id="street-light-post-top",
    name="Street light, post-top acorn lantern on a decorative cast pole (14 ft)",
    category="Landscaping & site context",
    keywords="street light lamp post lamppost post top lantern acorn decorative heritage pedestrian light "
    "town centre streetscape sidewalk light pathway lighting cast iron pole luminaire",
    size=(0.618, 4.25, 0.56),
)

reset()

PAINT = mat("paint", 0x1d2124, 0.42, 0.35)
CONCRETE = mat("concrete", 0xa9a59d, 0.95)
GLASS = mat("glass", 0xe9eef0, 0.08, 0.0, alpha=0.45)
LAMP = mat("lamp", 0xfff4d6, 0.3, emit=0xffe9b8, strength=1.5)
GOLD = mat("trim", 0xb08d3c, 0.35, 0.8)

parts = []
P = parts.append


def place(o, y=0.0):
    o.location = (0, 0, y)
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=True)
    return o


# --- footing collar: a round concrete collar flush-ish with the ground ---
P(lathe([(0.0, 0.0), (0.28, 0.0), (0.28, 0.04), (0.265, 0.06), (0.0, 0.06)], CONCRETE, segments=40, name="collar", axis="Y"))

# --- base: a cast, moulded base, fluted between the mouldings ---
P(lathe([
    (0.0, 0.06), (0.2, 0.06), (0.2, 0.1), (0.19, 0.11), (0.175, 0.12),  # plinth
    (0.175, 0.16), (0.16, 0.18), (0.155, 0.2),  # torus moulding
    (0.14, 0.24), (0.13, 0.6), (0.125, 0.62),  # the fluted drum
    (0.14, 0.64), (0.14, 0.67), (0.12, 0.7),  # its top moulding
    (0.1, 0.76), (0.085, 0.86), (0.075, 0.9), (0.0, 0.9),
], PAINT, segments=40, name="base", axis="Y"))
for i in range(16):
    a = 2 * math.pi * (i + 0.5) / 16
    r = 0.133
    P(rbox((0.018, 0.34, 0.018), (r * math.cos(a), 0.25, r * math.sin(a)), PAINT, bevel=0.007, base=True, name="flute", rot=(0, -a, 0)))
# The access door, on the side away from the road (+z).
P(rbox((0.11, 0.2, 0.03), (0, 0.34, 0.125), PAINT, bevel=0.008, base=True, name="door"))
P(cylinder(0.008, 0.01, (0, 0.44, 0.143), GOLD, axis="Z", verts=10, name="door-screw"))

# --- shaft: tapered, with collars ---
P(lathe([(0.0, 0.88), (0.07, 0.88), (0.065, 1.2), (0.055, 2.6), (0.05, 3.35), (0.0, 3.35)], PAINT, segments=32, name="shaft", axis="Y"))
for y, r, h in ((1.05, 0.085, 0.05), (1.9, 0.072, 0.04), (3.3, 0.07, 0.05)):
    P(lathe([(0.0, y - h / 2), (r - 0.01, y - h / 2), (r, y - h / 4), (r, y + h / 4), (r - 0.01, y + h / 2), (0.0, y + h / 2)], PAINT, segments=32, name="shaft-collar", axis="Y"))
# Ladder bar under the lantern, its ends finished with balls.
P(bar([(-0.28, 3.2, 0), (0.28, 3.2, 0)], 0.014, PAINT, sides=12, name="ladder-bar"))
for s in (-1, 1):
    P(sphere(0.03, (s * 0.28, 3.2, 0), PAINT, segs=14, rings=8, name="bar-end"))
    P(bar([(s * 0.06, 3.32, 0), (s * 0.12, 3.24, 0), (s * 0.2, 3.2, 0)], 0.01, PAINT, bend=0.04, sides=8, name="bar-scroll"))

# --- the lantern ---
# Fitter: a ribbed bowl on the shaft's top.
P(lathe([(0.0, 3.34), (0.06, 3.34), (0.08, 3.38), (0.14, 3.46), (0.17, 3.5), (0.17, 3.53), (0.0, 3.53)], PAINT, segments=36, name="fitter", axis="Y"))
for i in range(12):
    a = 2 * math.pi * i / 12
    P(rbox((0.012, 0.12, 0.012), (0.115 * math.cos(a), 3.42, 0.115 * math.sin(a)), PAINT, bevel=0.004, name="rib", rot=(0, -a, -0.8)))
P(cylinder(0.175, 0.018, (0, 3.535, 0), GOLD, axis="Y", verts=36, name="fitter-band"))
# The lamp inside the acorn (lit), on its neck.
P(cylinder(0.03, 0.1, (0, 3.59, 0), PAINT, axis="Y", verts=16, name="lamp-neck"))
P(sphere(0.06, (0, 3.71, 0), LAMP, scale=(1, 1.4, 1), segs=16, rings=10, name="lamp"))
# Crown cap over the acorn, and the finial.
P(lathe([(0.0, 3.96), (0.1, 3.96), (0.12, 3.975), (0.12, 3.995), (0.09, 4.03), (0.05, 4.07), (0.04, 4.09), (0.0, 4.09)], PAINT, segments=36, name="cap", axis="Y"))
for i in range(8):
    a = 2 * math.pi * i / 8
    P(rbox((0.02, 0.05, 0.008), (0.112 * math.cos(a), 3.995, 0.112 * math.sin(a)), PAINT, bevel=0.003, base=True, name="crown", rot=(0, -a + math.pi / 2, 0)))
P(lathe([(0.0, 4.09), (0.02, 4.09), (0.012, 4.13), (0.03, 4.17), (0.0, 4.25)], GOLD, segments=20, name="finial", axis="Y"))

post = node("post", parts, angle=40)

# The acorn glass (exported apart: no AO on it, none from it).
glass = lathe([(0.0, 3.54), (0.1, 3.54), (0.15, 3.58), (0.18, 3.66), (0.185, 3.74), (0.175, 3.83), (0.15, 3.9), (0.11, 3.96), (0.0, 3.96)],
              GLASS, segments=40, name="glass", axis="Y")
glass = node("glass", [glass], angle=60)
library_item(ITEM, [post], plain=[glass], ao_floor=0.45, ao_distance=0.3)

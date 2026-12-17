"""Electric submersible drainage pump, 3 in, set up to pump out a hole, modelled in Blender for the
library (npm run blender-model -- submersible-pump-3in).

The pump stands at the front: a lathed body (strainer foot with its slots and ribs, the pump
casing, the motor's finned can and its domed top with the cable gland), a lifting handle on top
and the side discharge, an elbow up to a camlock coupling. Its blue lay-flat hose leaves the
coupling, lies flat across the ground toward the back and ends rolled on itself; its power cable
loops back to a starter box (float switch, door, gland, stop button) on a small A-frame stand.

    ~/.venvs/bpy/bin/python scripts/blender/library/submersible-pump-3in.py OUT_DIR
"""
import math
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from lib import bar, cylinder, lathe, library_item, mat, member, node, rbox, reset, sphere, warp_mesh  # noqa: E402

ITEM = dict(
    id="submersible-pump-3in",
    name="Submersible drainage pump 75 mm (3 in, electric) with starter box and lay-flat hose",
    category="Dewatering & water treatment",
    keywords="submersible pump drainage pump electric pump sump pump dewatering pump puddle pump flygt type "
    "lay flat hose layflat discharge hose float switch starter box pumping out excavation 3 inch 75mm",
    size=(1.375, 0.973, 4.677),
)

reset()

BODY = mat("paint", 0x2f6fb5, 0.45, 0.2)
STEEL = mat("steel", 0x9aa0a6, 0.4, 0.75)
DARK = mat("dark", 0x2a2c2f, 0.6, 0.3)
RUBBER = mat("rubber", 0x17181a, 0.9)
HOSE = mat("hose", 0x2a5fb0, 0.7)
CABLE = mat("cable", 0x1e1f21, 0.65)
BOX = mat("box", 0xd9dcdf, 0.55)
RED = mat("stop", 0xc4161c, 0.4)
GREEN = mat("start", 0x2b9b4a, 0.4)
ALU = mat("alu", 0xb9bec4, 0.35, 0.8)
FLOAT = mat("float", 0xe7a21b, 0.5)

parts = []
P = parts.append

# --- the pump: lathed body, standing at the front ---
PX, PZ = 0.0, -1.95
pump = lathe([
    (0.0, 0.0), (0.12, 0.0), (0.125, 0.01), (0.125, 0.11), (0.11, 0.125),  # strainer foot
    (0.112, 0.14), (0.118, 0.15), (0.118, 0.26), (0.108, 0.275),  # pump casing
    (0.1, 0.285), (0.1, 0.56), (0.095, 0.575),  # motor can
    (0.08, 0.6), (0.05, 0.62), (0.0, 0.625),  # domed top
], BODY, segments=40, name="pump", axis="Y")
pump.location = (PX, -PZ, 0)
P(pump)
import bpy  # noqa: E402
for o in (pump,):
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=True)
# Strainer slots round the foot (dark), and the motor's cooling fins.
for i in range(18):
    a = 2 * math.pi * i / 18
    x, z = PX + 0.124 * math.cos(a), PZ + 0.124 * math.sin(a)
    P(rbox((0.012, 0.075, 0.03), (x, 0.022, z), DARK, bevel=0.003, segs=1, base=True, name="slot", rot=(0, -a, 0)))
for i in range(16):
    a = 2 * math.pi * (i + 0.5) / 16
    x, z = PX + 0.104 * math.cos(a), PZ + 0.104 * math.sin(a)
    P(rbox((0.016, 0.24, 0.006), (x, 0.3, z), BODY, bevel=0.002, segs=1, base=True, name="fin", rot=(0, -a, 0)))
P(cylinder(0.122, 0.012, (PX, 0.135, PZ), STEEL, axis="Y", verts=40, name="band"))
# Lifting handle: a bent bar over the top, on two lugs.
for s in (-1, 1):
    P(rbox((0.03, 0.05, 0.02), (PX + s * 0.075, 0.6, PZ), BODY, bevel=0.006, base=True, name="lug"))
P(bar([(PX - 0.075, 0.63, PZ), (PX - 0.075, 0.74, PZ), (PX + 0.075, 0.74, PZ), (PX + 0.075, 0.63, PZ)], 0.011, STEEL, bend=0.035, sides=12, name="handle"))
P(cylinder(0.018, 0.1, (PX, 0.74, PZ), RUBBER, axis="X", verts=12, name="grip"))
# Cable gland on top, off-centre.
P(cylinder(0.022, 0.04, (PX - 0.03, 0.64, PZ + 0.04), DARK, axis="Y", verts=12, name="gland"))
# Discharge: a stub out the side of the casing, an elbow up, a camlock coupling.
DX = PX + 0.12
P(cylinder(0.045, 0.1, (DX + 0.02, 0.2, PZ), BODY, axis="X", verts=20, name="outlet"))
P(cylinder(0.06, 0.02, (DX + 0.065, 0.2, PZ), BODY, axis="X", verts=20, name="flange"))
P(bar([(DX + 0.07, 0.2, PZ), (DX + 0.19, 0.2, PZ), (DX + 0.19, 0.12, PZ - 0.04), (DX + 0.19, 0.06, PZ + 0.12)], 0.042, ALU, bend=0.07, sides=16, name="elbow"))

# --- lay-flat hose: from the coupling, across the ground to the back, then rolled ---
HX0 = DX + 0.19
path = [(HX0, 0.05, PZ + 0.12), (HX0 + 0.05, 0.05, PZ + 0.6), (HX0 - 0.05, 0.05, PZ + 1.4), (HX0 - 0.2, 0.05, PZ + 2.3),
        (HX0 - 0.15, 0.05, PZ + 3.1), (HX0 + 0.05, 0.05, PZ + 3.7)]
P(cylinder(0.052, 0.09, (HX0, 0.06, PZ + 0.15), ALU, axis="Z", verts=20, name="camlock"))
for s in (-1, 1):
    P(bar([(HX0 + s * 0.052, 0.06, PZ + 0.13), (HX0 + s * 0.075, 0.09, PZ + 0.18)], 0.008, ALU, sides=8, name="cam-arm"))
hose = bar(path, 0.06, HOSE, bend=0.6, sides=12, name="hose", steps=6)


def flatten(x, y, z):
    return (x * 1.0, 0.002 + max(0.0, y) * 0.22, z)


warp_mesh(hose, flatten)
P(hose)
# The roll at the end: a flat reel of hose on its edge, lying down.
RX, RZ = HX0 + 0.05, PZ + 4.03
roll = lathe([(0.0, 0.0), (0.05, 0.0), (0.33, 0.0), (0.345, 0.008), (0.35, 0.03), (0.35, 0.075), (0.345, 0.095), (0.33, 0.105), (0.05, 0.105), (0.0, 0.105)],
             HOSE, segments=48, name="roll", axis="Y")
roll.location = (RX, -RZ, 0)
bpy.ops.object.select_all(action="DESELECT")
roll.select_set(True)
bpy.context.view_layer.objects.active = roll
bpy.ops.object.transform_apply(location=True)
P(roll)
# Its wraps drawn as rings on top.
for r in (0.08, 0.13, 0.18, 0.23, 0.28):
    P(lathe([(r - 0.008, 0.104), (r, 0.11), (r + 0.008, 0.104)], HOSE, segments=48, name="wrap", axis="Y"))
    parts[-1].location = (RX, -RZ, 0)
P(cylinder(0.05, 0.005, (RX, 0.106, RZ), DARK, axis="Y", verts=20, name="core"))
for o in parts[-6:]:
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=True)

# --- the starter box on its stand, and the cable to it ---
BX, BZ = -0.45, -1.0
for s in (-1, 1):
    P(member((BX + s * 0.18, 0.0, BZ - 0.12), (BX + s * 0.18, 0.95, BZ + 0.02), 0.04, 0.04, STEEL, bevel=0.006, name="stand-leg"))
    P(member((BX + s * 0.18, 0.0, BZ + 0.2), (BX + s * 0.18, 0.62, BZ + 0.05), 0.035, 0.035, STEEL, bevel=0.005, name="stand-strut"))
    P(rbox((0.07, 0.01, 0.07), (BX + s * 0.18, 0.0, BZ - 0.12), STEEL, bevel=0.002, segs=1, base=True, name="foot"))
    P(rbox((0.07, 0.01, 0.07), (BX + s * 0.18, 0.0, BZ + 0.2), STEEL, bevel=0.002, segs=1, base=True, name="foot"))
P(member((BX - 0.2, 0.3, BZ - 0.08), (BX + 0.2, 0.3, BZ - 0.08), 0.03, 0.03, STEEL, bevel=0.005, name="rail"))
P(rbox((0.36, 0.42, 0.16), (BX, 0.52, BZ - 0.03), BOX, bevel=0.018, step=0.12, base=True, name="box"))
P(rbox((0.32, 0.38, 0.012), (BX, 0.54, BZ - 0.115), BOX, bevel=0.006, base=True, name="door"))
P(rbox((0.02, 0.07, 0.02), (BX + 0.13, 0.7, BZ - 0.125), DARK, bevel=0.004, base=True, name="latch"))
P(cylinder(0.022, 0.02, (BX - 0.06, 0.82, BZ - 0.125), RED, axis="Z", verts=16, name="stop"))
P(cylinder(0.018, 0.02, (BX + 0.02, 0.82, BZ - 0.125), GREEN, axis="Z", verts=16, name="start"))
P(rbox((0.14, 0.05, 0.004), (BX - 0.02, 0.62, BZ - 0.123), mat("label", 0xf0f0ea, 0.5), bevel=0.001, segs=1, base=True, name="label"))
P(rbox((0.42, 0.03, 0.22), (BX, 0.94, BZ - 0.03), BOX, bevel=0.01, base=True, name="hood"))
P(cylinder(0.02, 0.03, (BX - 0.08, 0.51, BZ - 0.03), DARK, axis="Y", verts=12, name="box-gland"))
P(cylinder(0.02, 0.03, (BX + 0.08, 0.51, BZ - 0.03), DARK, axis="Y", verts=12, name="box-gland"))
# Power cable from the pump's gland, looping over the ground to the box.
P(bar([(PX - 0.03, 0.66, PZ + 0.04), (PX - 0.05, 0.7, PZ + 0.1), (PX - 0.12, 0.02, PZ + 0.3), (PX - 0.35, 0.015, PZ + 0.55),
       (PX - 0.55, 0.015, PZ + 0.7), (BX - 0.15, 0.015, BZ - 0.05), (BX - 0.08, 0.1, BZ - 0.03), (BX - 0.08, 0.5, BZ - 0.03)], 0.011, CABLE, bend=0.12, sides=8, name="cable"))
# Supply cable away to the back, and the float switch on its lead near the pump.
P(bar([(BX + 0.08, 0.5, BZ - 0.03), (BX + 0.08, 0.1, BZ - 0.0), (BX + 0.0, 0.015, BZ + 0.3), (BX - 0.1, 0.015, BZ + 1.2),
       (BX - 0.05, 0.015, BZ + 2.0)], 0.011, CABLE, bend=0.15, sides=8, name="supply"))
P(bar([(PX - 0.06, 0.45, PZ - 0.08), (PX - 0.14, 0.3, PZ - 0.16), (PX - 0.2, 0.06, PZ - 0.2)], 0.006, CABLE, bend=0.05, sides=8, name="float-lead"))
P(sphere(0.055, (PX - 0.24, 0.04, PZ - 0.22), FLOAT, scale=(1.0, 0.7, 1.4), segs=16, rings=10, name="float"))
P(rbox((0.06, 0.03, 0.03), (PX - 0.06, 0.44, PZ - 0.1), DARK, bevel=0.005, base=True, name="float-clamp"))

item = node("pump", parts, angle=40)
library_item(ITEM, [item], ao_floor=0.45, ao_distance=0.3)

"""Above-grade backflow preventer assembly, 4 in reduced pressure zone (RPZ), in its guard cage on a
concrete pad, modelled in Blender for the library (npm run blender-model -- backflow-rpz-4in).

The water main comes up out of the pad through a flanged riser and elbow, runs through the first
OS&Y gate valve (handwheel, yoke, rising stem), the two check valve bodies with their domed covers
and the relief valve hanging under them (its air-gap funnel over the drain), four test cocks, the
second gate valve, and back down into the ground; pipe supports under it. Round it, a lockable
guard cage: angle frame, vertical bars, a hinged lid and a padlock hasp.

    ~/.venvs/bpy/bin/python scripts/blender/library/backflow-rpz-4in.py OUT_DIR
"""
import math
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from lib import bar, cylinder, lathe, library_item, mat, member, node, rbox, reset  # noqa: E402
import bpy  # noqa: E402

ITEM = dict(
    id="backflow-rpz-4in",
    name="Backflow preventer, 4 in RPZ above grade (gate valves, relief valve) in a guard cage on its pad",
    category="Utilities",
    keywords="backflow preventer rpz reduced pressure zone backflow assembly double check water service fire line "
    "os&y gate valve backflow cage enclosure water main riser test cocks relief valve cross connection",
    size=(2.44, 1.46, 1.22),
)

reset()

CONCRETE = mat("concrete", 0xb2aea6, 0.95)
DUCTILE = mat("pipe", 0x1f3f7a, 0.5, 0.3)
BRONZE = mat("valve", 0x6b5a3a, 0.45, 0.7)
EPOXY = mat("valve-red", 0xa6261d, 0.45, 0.25)
STEEL = mat("steel", 0x8d9399, 0.4, 0.75)
CAGE = mat("cage", 0x2f5a35, 0.55, 0.35)
BRASS = mat("brass", 0xb08b3a, 0.3, 0.9)
DARK = mat("dark", 0x2b2d30, 0.6, 0.4)

parts = []
P = parts.append

# --- pad ---
P(rbox((2.44, 0.15, 1.22), (0, 0, 0), CONCRETE, bevel=0.025, step=0.3, base=True, name="pad"))
TOP = 0.15

# --- the run: risers, elbows, valves, along x at height Y ---
Y = 0.62
R = 0.06  # 4 in pipe
XA, XB = -0.92, 0.92  # the risers


def flange(x, y, z, axis="X", r=0.115):
    P(cylinder(r, 0.025, (x, y, z), DUCTILE, axis=axis, verts=28, name="flange"))
    n = 8
    for k in range(n):
        a = 2 * math.pi * (k + 0.5) / n
        if axis == "X":
            P(cylinder(0.011, 0.045, (x, y + 0.092 * math.sin(a), z + 0.092 * math.cos(a)), STEEL, axis="X", verts=6, name="bolt"))
        else:
            P(cylinder(0.011, 0.045, (x + 0.092 * math.cos(a), y, z + 0.092 * math.sin(a)), STEEL, axis="Y", verts=6, name="bolt"))


for x in (XA, XB):
    P(cylinder(R, Y - TOP - 0.1, (x, TOP + (Y - TOP - 0.1) / 2, 0), DUCTILE, axis="Y", verts=24, name="riser"))
    P(cylinder(0.1, 0.02, (x, TOP + 0.01, 0), CONCRETE, axis="Y", verts=24, name="riser-collar"))
    flange(x, TOP + 0.2, 0, "Y")
    s = 1 if x > 0 else -1
    P(bar([(x, Y - 0.12, 0), (x, Y, 0), (x - s * 0.14, Y, 0)], R, DUCTILE, bend=0.12, sides=24, name="elbow", steps=6))
    flange(x - s * 0.15, Y, 0)

# Gate valves (OS&Y), then the RPZ body between.
def gate_valve(x):
    P(lathe([(0.0, x - 0.11), (0.115, x - 0.11), (0.115, x - 0.085), (0.08, x - 0.075), (0.1, x - 0.03), (0.1, x + 0.03), (0.08, x + 0.075),
             (0.115, x + 0.085), (0.115, x + 0.11), (0.0, x + 0.11)], EPOXY, segments=28, name="gate-body", axis="X"))
    bpy.context.active_object
    parts[-1].location = (0, 0, Y)
    bpy.ops.object.select_all(action="DESELECT")
    parts[-1].select_set(True)
    bpy.context.view_layer.objects.active = parts[-1]
    bpy.ops.object.transform_apply(location=True)
    # Bonnet, yoke, stem and handwheel.
    P(rbox((0.15, 0.2, 0.09), (x, Y + 0.06, 0), EPOXY, bevel=0.02, base=True, name="bonnet"))
    P(rbox((0.17, 0.025, 0.11), (x, Y + 0.255, 0), EPOXY, bevel=0.006, base=True, name="bonnet-flange"))
    for s in (-1, 1):
        P(member((x + s * 0.06, Y + 0.28, 0), (x + s * 0.035, Y + 0.5, 0), 0.025, 0.03, EPOXY, bevel=0.006, name="yoke"))
    P(rbox((0.1, 0.04, 0.05), (x, Y + 0.49, 0), EPOXY, bevel=0.008, base=True, name="yoke-top"))
    P(cylinder(0.012, 0.34, (x, Y + 0.5, 0), BRASS, axis="Y", verts=10, name="stem"))
    hw = Y + 0.55
    ring = [(x + 0.12 * math.cos(2 * math.pi * k / 20), hw, 0.12 * math.sin(2 * math.pi * k / 20)) for k in range(21)]
    P(bar(ring, 0.013, EPOXY, bend=0.0, sides=8, name="handwheel"))
    for k in range(4):
        a = math.pi / 4 + k * math.pi / 2
        P(bar([(x, hw, 0), (x + 0.115 * math.cos(a), hw, 0.115 * math.sin(a))], 0.009, EPOXY, sides=8, name="spoke"))
    P(cylinder(0.025, 0.04, (x, hw, 0), EPOXY, axis="Y", verts=12, name="hub"))


GA, GB = XA + 0.3, XB - 0.3
gate_valve(GA)
gate_valve(GB)
# Short spools from the elbows to the gates.
for x0, x1 in ((XA + 0.15, GA - 0.11), (GB + 0.11, XB - 0.15)):
    P(cylinder(R, x1 - x0, ((x0 + x1) / 2, Y, 0), DUCTILE, axis="X", verts=24, name="spool"))

# The RPZ body: two check modules with domed covers, the relief valve under between them.
X0, X1 = GA + 0.11, GB - 0.11
P(cylinder(0.075, X1 - X0, ((X0 + X1) / 2, Y, 0), BRONZE, axis="X", verts=28, name="rpz-body"))
for x in (X0 + 0.01, X1 - 0.01):
    P(cylinder(0.115, 0.022, (x, Y, 0), BRONZE, axis="X", verts=28, name="rpz-flange"))
for xc in (X0 + 0.2, X1 - 0.22):
    P(lathe([(0.0, Y + 0.0), (0.12, Y + 0.0), (0.12, Y + 0.1), (0.13, Y + 0.11), (0.13, Y + 0.13), (0.11, Y + 0.16), (0.06, Y + 0.19), (0.0, Y + 0.2)],
            BRONZE, segments=32, name="check-cover", axis="Y"))
    o = parts[-1]
    o.location = (xc, 0, 0)
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=True)
    for k in range(8):
        a = 2 * math.pi * k / 8
        P(cylinder(0.01, 0.03, (xc + 0.122 * math.cos(a), Y + 0.14, 0.122 * math.sin(a)), STEEL, axis="Y", verts=6, name="cover-bolt"))
# Relief valve under the middle, with its air-gap funnel and drain down to the pad.
XR = (X0 + X1) / 2
P(cylinder(0.035, 0.1, (XR, Y - 0.12, 0), BRONZE, axis="Y", verts=16, name="relief-neck"))
P(lathe([(0.0, Y - 0.34), (0.06, Y - 0.34), (0.1, Y - 0.3), (0.1, Y - 0.2), (0.07, Y - 0.17), (0.0, Y - 0.17)], BRONZE, segments=28, name="relief", axis="Y"))
parts[-1].location = (XR, 0, 0)
bpy.ops.object.select_all(action="DESELECT")
parts[-1].select_set(True)
bpy.context.view_layer.objects.active = parts[-1]
bpy.ops.object.transform_apply(location=True)
P(lathe([(0.03, Y - 0.38), (0.035, Y - 0.38), (0.07, Y - 0.42), (0.035, Y - 0.47), (0.035, TOP + 0.04), (0.03, TOP + 0.04)], BRONZE, segments=24, name="air-gap", axis="Y"))
parts[-1].location = (XR, 0, 0)
bpy.ops.object.select_all(action="DESELECT")
parts[-1].select_set(True)
bpy.context.view_layer.objects.active = parts[-1]
bpy.ops.object.transform_apply(location=True)
P(cylinder(0.07, 0.03, (XR, TOP + 0.015, 0), DARK, axis="Y", verts=20, name="drain-grate"))
# Test cocks: little ball valves with their tee handles, on the near side.
for x in (GA + 0.18, X0 + 0.35, X1 - 0.37, X1 - 0.12):
    P(cylinder(0.014, 0.06, (x, Y + 0.0, -0.105), BRASS, axis="Z", verts=10, name="cock"))
    P(cylinder(0.02, 0.03, (x, Y, -0.13), BRASS, axis="Z", verts=10, name="cock-body"))
    P(rbox((0.05, 0.008, 0.012), (x, Y + 0.022, -0.13), DARK, bevel=0.003, segs=1, base=True, name="cock-handle"))
# Pipe supports: adjustable stands on the pad under each gate.
for x in (GA, GB):
    P(cylinder(0.022, Y - 0.115 - TOP, (x, TOP + (Y - 0.115 - TOP) / 2, 0), STEEL, axis="Y", verts=12, name="support"))
    P(rbox((0.16, 0.012, 0.16), (x, TOP, 0), STEEL, bevel=0.003, segs=1, base=True, name="support-base"))
    P(bar([(x - 0.09, Y - 0.12, 0), (x, Y - 0.135, 0), (x + 0.09, Y - 0.12, 0)], 0.012, STEEL, bend=0.06, sides=8, name="saddle"))

# --- guard cage: angle frame, bars, a hinged lid ---
W, D, H = 2.32, 1.1, 1.42 - TOP
cy0 = TOP
for sx in (-1, 1):
    for sz in (-1, 1):
        P(rbox((0.045, H, 0.045), (sx * W / 2, cy0, sz * D / 2), CAGE, bevel=0.006, base=True, name="post"))
for y in (cy0 + 0.03, cy0 + H - 0.03):
    for sz in (-1, 1):
        P(rbox((W, 0.04, 0.04), (0, y - 0.02, sz * D / 2), CAGE, bevel=0.006, base=True, name="rail"))
    for sx in (-1, 1):
        P(rbox((0.04, 0.04, D), (sx * W / 2, y - 0.02, 0), CAGE, bevel=0.006, base=True, name="rail"))
# Vertical bars round the sides.
for sz in (-1, 1):
    n = 22
    for i in range(1, n):
        x = -W / 2 + W * i / n
        P(cylinder(0.008, H - 0.06, (x, cy0 + H / 2, sz * D / 2), CAGE, axis="Y", verts=6, name="bar"))
for sx in (-1, 1):
    n = 10
    for i in range(1, n):
        z = -D / 2 + D * i / n
        P(cylinder(0.008, H - 0.06, (sx * W / 2, cy0 + H / 2, z), CAGE, axis="Y", verts=6, name="bar"))
# The lid: a frame and bars across, hinged at the back, the hasp at the front.
LY = cy0 + H
for sz in (-1, 1):
    P(rbox((W + 0.06, 0.035, 0.035), (0, LY, sz * (D / 2 + 0.02)), CAGE, bevel=0.005, base=True, name="lid-frame"))
for sx in (-1, 1):
    P(rbox((0.035, 0.035, D + 0.04), (sx * (W / 2 + 0.03), LY, 0), CAGE, bevel=0.005, base=True, name="lid-frame"))
for i in range(1, 22):
    x = -W / 2 + W * i / 22
    P(cylinder(0.008, D, (x, LY + 0.018, 0), CAGE, axis="Z", verts=6, name="lid-bar"))
for x in (-0.7, 0.7):
    P(cylinder(0.018, 0.12, (x, LY - 0.01, D / 2 + 0.03), STEEL, axis="X", verts=10, name="hinge"))
P(rbox((0.06, 0.12, 0.012), (0, LY - 0.08, -D / 2 - 0.03), STEEL, bevel=0.003, base=True, name="hasp"))
P(rbox((0.05, 0.05, 0.022), (0, LY - 0.12, -D / 2 - 0.05), BRASS, bevel=0.008, base=True, name="padlock"))
P(bar([(-0.015, LY - 0.07, -D / 2 - 0.05), (-0.015, LY - 0.04, -D / 2 - 0.05), (0.015, LY - 0.04, -D / 2 - 0.05), (0.015, LY - 0.07, -D / 2 - 0.05)],
      0.005, STEEL, bend=0.012, sides=6, name="shackle"))

item = node("rpz", parts, angle=40)
library_item(ITEM, [item], ao_floor=0.42, ao_distance=0.3)

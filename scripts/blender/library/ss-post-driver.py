"""Hydraulic post driver attachment for a skid steer, parked on its stand with a fence post under its
cap, modelled in Blender for the library (npm run blender-model -- ss-post-driver).

At the back, the universal quick-attach plate (its top lip, side channels, lower lock slots) on a
side-shift carriage with its two cylinders; the 8 ft box-section mast stood up off a tilt frame
with its tilt rams; the hydraulic hammer running in the mast's guides on wear pads, its lift ram
up the back of the mast, and the round drive cap under it with a timber post in it; hoses in a
loop from the plate's couplers to the hammer valve; the parking stand's two legs and foot.

    ~/.venvs/bpy/bin/python scripts/blender/library/ss-post-driver.py OUT_DIR
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from lib import bar, cylinder, lathe, library_item, mat, member, node, panel, rbox, reset  # noqa: E402

ITEM = dict(
    id="ss-post-driver",
    name="Skid steer post driver attachment (hydraulic hammer, 8 ft mast) with a fence post",
    category="Heavy equipment",
    keywords="post driver post pounder post rammer fence post driver skid steer attachment hydraulic post driver "
    "fencing guardrail posts sign posts t-post driver ag fence pile driver small",
    size=(1.27, 2.74, 1.1),
)

reset()

PAINT = mat("paint", 0xd3541d, 0.45, 0.2)
DARK = mat("dark", 0x2b2d30, 0.6, 0.35)
STEEL = mat("steel", 0x8b9197, 0.4, 0.75)
CHROME = mat("chrome", 0xcdd2d6, 0.18, 0.95)
RUBBER = mat("rubber", 0x18191b, 0.85)
POST = mat("post", 0x8f6b45, 0.9)
POSTEND = mat("post-end", 0xb99467, 0.85)
WEAR = mat("wear", 0xe6e1d2, 0.6)

parts = []
P = parts.append

# --- quick-attach plate at the back (+z), on its stand ---
QZ = 0.42
P(rbox((1.14, 0.56, 0.02), (0, 0.18, QZ), PAINT, bevel=0.006, base=True, name="qa-plate"))
P(panel([(QZ - 0.01, 0.72), (QZ + 0.11, 0.66), (QZ + 0.11, 0.62), (QZ - 0.01, 0.68)], -0.57, 0.57, PAINT, bevel=0.008, name="qa-lip"))
for s in (-1, 1):
    P(rbox((0.08, 0.5, 0.08), (s * 0.38, 0.2, QZ + 0.05), PAINT, bevel=0.01, base=True, name="qa-channel"))
    P(rbox((0.1, 0.07, 0.03), (s * 0.38, 0.17, QZ + 0.105), DARK, bevel=0.006, base=True, name="qa-slot"))
P(rbox((1.0, 0.06, 0.08), (0, 0.42, QZ - 0.05), PAINT, bevel=0.01, base=True, name="qa-cross"))
# Couplers on the plate's top, the case drain beside them.
for x in (-0.12, 0.0, 0.12):
    P(cylinder(0.018, 0.08, (x, 0.75, QZ + 0.03), CHROME, axis="Y", verts=12, name="coupler"))
    P(cylinder(0.024, 0.03, (x, 0.71, QZ + 0.03), DARK, axis="Y", verts=12, name="coupler-nut"))

# --- side-shift carriage and tilt frame ahead of the plate ---
P(rbox((1.0, 0.1, 0.1), (0, 0.2, QZ - 0.12), PAINT, bevel=0.012, base=True, name="carriage-rail"))
P(rbox((1.0, 0.1, 0.1), (0, 0.55, QZ - 0.12), PAINT, bevel=0.012, base=True, name="carriage-rail"))
P(rbox((0.36, 0.5, 0.1), (0.12, 0.17, QZ - 0.22), PAINT, bevel=0.015, base=True, name="carriage"))
for s in (-1, 1):
    P(cylinder(0.032, 0.32, (0.12 + s * 0.3, 0.38, QZ - 0.18), DARK, axis="X", verts=14, name="shift-ram"))
    P(cylinder(0.016, 0.16, (0.12 + s * 0.5, 0.38, QZ - 0.18), CHROME, axis="X", verts=10, name="shift-rod"))
# Tilt frame: the mast hangs off a pivot on the carriage, two rams to its top.
MX, MZ = 0.12, QZ - 0.46  # mast centre
P(cylinder(0.05, 0.32, (MX, 0.3, QZ - 0.3), DARK, axis="X", verts=16, name="tilt-pivot"))
for s in (-1, 1):
    P(member((MX + s * 0.12, 0.3, QZ - 0.3), (MX + s * 0.12, 0.3, MZ + 0.08), 0.04, 0.12, PAINT, bevel=0.008, name="tilt-arm"))
    P(member((MX + s * 0.2, 0.62, QZ - 0.27), (MX + s * 0.11, 1.25, MZ + 0.1), 0.07, 0.07, DARK, bevel=0.012, name="tilt-ram"))
    P(member((MX + s * 0.13, 1.1, MZ + 0.11), (MX + s * 0.11, 1.4, MZ + 0.1), 0.032, 0.032, CHROME, bevel=0.01, name="tilt-rod"))
    P(cylinder(0.03, 0.06, (MX + s * 0.11, 1.4, MZ + 0.1), DARK, axis="X", verts=12, name="tilt-eye"))

# --- the mast: a box section with guide rails on its front face ---
MW, MD = 0.2, 0.16
P(rbox((MW, 2.6, MD), (MX, 0.14, MZ), PAINT, bevel=0.015, step=0.3, base=True, name="mast"))
P(rbox((MW + 0.06, 0.04, MD + 0.06), (MX, 2.7, MZ), PAINT, bevel=0.01, base=True, name="mast-cap"))
for s in (-1, 1):
    P(rbox((0.025, 2.4, 0.03), (MX + s * (MW / 2 - 0.0125), 0.24, MZ - MD / 2 - 0.015), STEEL, bevel=0.005, base=True, name="guide"))
# Parking stand: two legs and a foot plate in front and behind.
for s in (-1, 1):
    P(member((MX + s * 0.1, 0.4, MZ), (MX + s * 0.42, 0.03, MZ), 0.05, 0.05, PAINT, bevel=0.008, name="stand-leg"))
    P(rbox((0.16, 0.025, 0.3), (MX + s * 0.44, 0.0, MZ), DARK, bevel=0.006, base=True, name="stand-foot"))
P(rbox((0.3, 0.14, 0.3), (MX, 0.0, MZ), DARK, bevel=0.012, base=True, name="mast-foot"))
P(member((MX, 0.14, MZ), (MX, 0.14, QZ), 0.08, 0.06, PAINT, bevel=0.008, name="stand-tie"))
P(rbox((0.5, 0.025, 0.12), (MX, 0.0, QZ - 0.05), DARK, bevel=0.006, base=True, name="plate-foot"))

# --- hammer in the guides, its lift ram, the cap and the post ---
HZ = MZ - MD / 2 - 0.2
HY = 1.15
P(rbox((0.3, 0.85, 0.3), (MX, HY, HZ), PAINT, bevel=0.03, step=0.2, base=True, name="hammer"))
P(rbox((0.32, 0.06, 0.32), (MX, HY + 0.85, HZ), DARK, bevel=0.01, base=True, name="hammer-top"))
for s in (-1, 1):
    for y in (HY + 0.1, HY + 0.65):
        P(rbox((0.05, 0.12, 0.06), (MX + s * (MW / 2 - 0.01), y, HZ + 0.17), WEAR, bevel=0.008, base=True, name="wear-pad"))
    P(rbox((0.04, 0.8, 0.08), (MX + s * (MW / 2 + 0.03), HY + 0.02, HZ + 0.18), DARK, bevel=0.008, base=True, name="slide"))
P(rbox((0.16, 0.12, 0.1), (MX + 0.08, HY + 0.6, HZ - 0.19), DARK, bevel=0.015, base=True, name="valve"))
P(cylinder(0.035, 0.05, (MX, HY + 0.95, HZ), DARK, axis="Y", verts=14, name="accumulator-neck"))
P(lathe([(0.0, HY + 0.96), (0.07, HY + 0.98), (0.08, HY + 1.05), (0.07, HY + 1.12), (0.0, HY + 1.14)], DARK, segments=24, name="accumulator", axis="Y"))
parts[-1].location = (MX, -HZ, 0)
import bpy  # noqa: E402
bpy.ops.object.select_all(action="DESELECT")
parts[-1].select_set(True)
bpy.context.view_layer.objects.active = parts[-1]
bpy.ops.object.transform_apply(location=True)
# Lift ram on the back of the mast, rod down to the hammer's lug.
P(cylinder(0.04, 0.8, (MX, 2.2, MZ + MD / 2 + 0.05), DARK, axis="Y", verts=16, name="lift-ram"))
P(cylinder(0.02, 0.5, (MX, 1.6, MZ + MD / 2 + 0.05), CHROME, axis="Y", verts=12, name="lift-rod"))
P(rbox((0.06, 0.08, 0.14), (MX, 1.98, MZ + MD / 2 + 0.03), DARK, bevel=0.008, name="ram-mount"))
# Drive cap: a round sleeve under the hammer, the post's top in it.
P(lathe([(0.0, HY - 0.02), (0.1, HY - 0.02), (0.1, HY - 0.06), (0.085, HY - 0.08), (0.085, HY - 0.3), (0.095, HY - 0.32), (0.095, HY - 0.36),
         (0.075, HY - 0.36), (0.075, HY - 0.02)], STEEL, segments=28, name="cap", axis="Y"))
parts[-1].location = (MX, -HZ, 0)
bpy.ops.object.select_all(action="DESELECT")
parts[-1].select_set(True)
bpy.context.view_layer.objects.active = parts[-1]
bpy.ops.object.transform_apply(location=True)
P(cylinder(0.065, HY - 0.06, (MX, (HY - 0.06) / 2, HZ), POST, axis="Y", verts=16, name="post"))
P(cylinder(0.06, 0.01, (MX, 0.005, HZ), POSTEND, axis="Y", verts=16, name="post-end"))
# Hoses from the couplers up and over to the valve.
for i, dx in enumerate((-0.12, 0.0)):
    P(bar([(dx, 0.79, QZ + 0.03), (dx, 0.95, QZ + 0.02), (MX - 0.3 + 0.05 * i, 1.6, MZ + 0.15), (MX - 0.2, 1.85, HZ + 0.05),
           (MX + 0.08 - 0.03 * i, HY + 0.68, HZ - 0.2)], 0.014, RUBBER, bend=0.25, sides=8, name="hose"))

item = node("driver", parts, angle=40)
library_item(ITEM, [item], ao_floor=0.42, ao_distance=0.3)

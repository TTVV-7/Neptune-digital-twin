"""Rescue stretcher station, modelled in Blender for the library (npm run blender-model --
rescue-stretcher-station).

A free-standing post-mounted board under a small canopy: two galvanised posts on base plates, the
green backboard with the first aid sign, and a moulded basket stretcher (Stokes type: an orange
shell, its aluminium rim rail with hand holds, the strap set across it) standing in its foot
bracket, held by a strap at the top; a first aid cabinet and a rescue bag on a hook beside it.

    ~/.venvs/bpy/bin/python scripts/blender/library/rescue-stretcher-station.py OUT_DIR
"""
import math
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import bpy  # noqa: E402  (first: bmesh comes with it)
import bmesh  # noqa: E402
from lib import (apply_mods, bar, cylinder, g, hard, library_item, link, lathe, mat, member, node, panel,  # noqa: E402
                 rbox, reset, rounded_rect, sphere)

ITEM = dict(
    id="rescue-stretcher-station",
    name="Rescue stretcher station (basket stretcher, first aid cabinet, canopy on posts)",
    category="Site services",
    keywords="rescue stretcher basket stretcher stokes litter emergency stretcher station first aid point casualty "
    "evacuation rescue equipment safety station confined space rescue work at height rescue",
    size=(1.64, 2.55, 0.69),
)

reset()

GALV = mat("galvanised", 0x9aa0a5, 0.45, 0.65)
BOARD = mat("board", 0x0f7a3a, 0.55)
WHITE = mat("white", 0xf1f2ee, 0.5)
SHELL = mat("shell", 0xe8641b, 0.45)
ALU = mat("aluminium", 0xc2c7cc, 0.3, 0.85)
STRAP = mat("strap", 0x1b1c1e, 0.8)
BUCKLE = mat("buckle", 0x8a9096, 0.35, 0.8)
ROOF = mat("roof", 0x5d646b, 0.45, 0.5)
RED = mat("bag", 0xb31d1d, 0.7)

parts = []
P = parts.append

# --- posts, canopy, backboard ---
PX = 0.7
for s in (-1, 1):
    P(rbox((0.08, 2.45, 0.08), (s * PX, 0, 0.12), GALV, bevel=0.008, base=True, name="post"))
    P(rbox((0.24, 0.012, 0.24), (s * PX, 0, 0.12), GALV, bevel=0.003, segs=1, base=True, name="baseplate"))
    for dx in (-0.08, 0.08):
        for dz in (-0.08, 0.08):
            P(cylinder(0.012, 0.03, (s * PX + dx, 0.025, 0.12 + dz), GALV, axis="Y", verts=6, name="anchor"))
    P(rbox((0.04, 0.025, 0.42), (s * PX, 2.38, -0.05), GALV, bevel=0.005, base=True, name="canopy-arm"))
# Canopy: a sheet with a turned-down front edge, sloped to the back.
P(panel([(-0.34, 2.47), (0.33, 2.53), (0.33, 2.55), (-0.36, 2.49), (-0.36, 2.42), (-0.34, 2.42)], -0.8, 0.8, ROOF, bevel=0.006, name="canopy"))
for y in (0.35, 2.15):
    P(rbox((1.4, 0.06, 0.04), (0, y, 0.12), GALV, bevel=0.006, base=True, name="rail"))
P(rbox((1.32, 2.0, 0.02), (0, 0.3, 0.09), BOARD, bevel=0.006, step=0.4, base=True, name="board"))
# The sign at the top: white panel, green square, white cross.
P(rbox((0.5, 0.3, 0.006), (0.42, 1.95, 0.077), WHITE, bevel=0.002, segs=1, base=True, name="sign"))
P(rbox((0.2, 0.2, 0.004), (0.3, 2.0, 0.072), BOARD, bevel=0.001, segs=1, base=True, name="sign-square"))
P(rbox((0.13, 0.04, 0.003), (0.3, 2.08, 0.069), WHITE, bevel=0.001, segs=1, base=True, name="cross"))
P(rbox((0.04, 0.13, 0.003), (0.3, 2.035, 0.069), WHITE, bevel=0.001, segs=1, base=True, name="cross"))
for i in range(3):
    P(rbox((0.18, 0.025, 0.003), (0.52, 2.04 + i * 0.05, 0.072), BOARD, bevel=0.001, segs=1, base=True, name="sign-text"))

# --- the basket stretcher, standing on its foot ---
SX, SY0, SZ = -0.2, 0.22, -0.12  # its middle across, its foot, the face of its rim
LEN, WID, DEEP = 1.85, 0.56, 0.19


def shell():
    """The basket: rings of its rounded outline, drawn in toward the bottom, given a thickness."""
    outline = rounded_rect(WID, LEN, 0.24, steps=6)
    bm = bmesh.new()
    rings = []
    for k, (d, sc) in enumerate(((0.0, 1.0), (0.06, 0.985), (0.13, 0.95), (DEEP, 0.88))):
        ring = []
        for x, y in outline:
            gx = SX + x * (sc if k < 3 else sc * 0.85)
            gy = SY0 + LEN / 2 + y * sc
            ring.append(bm.verts.new(g(gx, gy, SZ + d)))
        rings.append(ring)
    n = len(outline)
    for a, b in zip(rings, rings[1:]):
        for i in range(n):
            bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    bm.faces.new(list(reversed(rings[-1])))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("shell")
    bm.to_mesh(me)
    bm.free()
    o = link(bpy.data.objects.new("shell", me))
    me.materials.append(SHELL)
    m = o.modifiers.new("solid", "SOLIDIFY")
    m.thickness = 0.008
    m.offset = 1
    apply_mods(o)
    return hard(o, 35)


P(shell())
# The rim rail round the top edge, and hand holds (upright loops) along the sides.
rim = [(SX + x, SY0 + LEN / 2 + y, SZ - 0.012) for x, y in rounded_rect(WID + 0.02, LEN + 0.02, 0.25, steps=6)]
P(bar(rim + [rim[0]], 0.013, ALU, bend=0.0, sides=10, name="rim"))
for s in (-1, 1):
    for y in (0.4, 0.95, 1.5):
        P(bar([(SX + s * (WID / 2 + 0.01), SY0 + y - 0.1, SZ - 0.012), (SX + s * (WID / 2 + 0.06), SY0 + y - 0.07, SZ - 0.02),
               (SX + s * (WID / 2 + 0.06), SY0 + y + 0.07, SZ - 0.02), (SX + s * (WID / 2 + 0.01), SY0 + y + 0.1, SZ - 0.012)],
              0.01, ALU, bend=0.03, sides=8, name="handhold"))
# Straps across the inside, at chest, hips, knees and feet, with buckles.
for y in (1.45, 1.05, 0.7, 0.35):
    P(rbox((WID - 0.04, 0.05, 0.006), (SX, SY0 + y, SZ + 0.03), STRAP, bevel=0.002, segs=1, base=True, name="strap"))
    P(rbox((0.06, 0.06, 0.012), (SX + 0.05, SY0 + y - 0.005, SZ + 0.022), BUCKLE, bevel=0.003, segs=1, base=True, name="buckle"))
# Head pad.
P(rbox((0.3, 0.12, 0.05), (SX, SY0 + LEN - 0.25, SZ + 0.12), STRAP, bevel=0.02, base=True, name="head-pad"))
# Foot bracket: a steel tray off the rail it stands in; a strap round its top to the board.
P(rbox((WID + 0.1, 0.03, 0.24), (SX, SY0 - 0.03, SZ + 0.07), GALV, bevel=0.006, base=True, name="foot-tray"))
for s in (-1, 1):
    P(rbox((0.03, 0.12, 0.24), (SX + s * (WID / 2 + 0.05), SY0 - 0.03, SZ + 0.07), GALV, bevel=0.006, base=True, name="foot-cheek"))
    P(member((SX + s * (WID / 2 + 0.05), SY0 - 0.02, SZ + 0.22), (SX + s * (WID / 2 + 0.05), 0.35, 0.1), 0.03, 0.03, GALV, bevel=0.005, name="foot-strut"))
P(rbox((WID + 0.06, 0.05, 0.008), (SX, SY0 + LEN - 0.35, SZ - 0.03), mat("strap-yellow", 0xe2b21c, 0.75), bevel=0.002, segs=1, base=True, name="hold-strap"))

# --- first aid cabinet and the rescue bag ---
CX = 0.45
P(rbox((0.36, 0.46, 0.16), (CX, 1.2, 0.0), WHITE, bevel=0.015, step=0.15, base=True, name="cabinet"))
P(rbox((0.32, 0.42, 0.01), (CX, 1.22, -0.083), WHITE, bevel=0.004, base=True, name="cabinet-door"))
P(rbox((0.16, 0.16, 0.004), (CX, 1.36, -0.09), BOARD, bevel=0.001, segs=1, base=True, name="cab-square"))
P(rbox((0.1, 0.03, 0.003), (CX, 1.425, -0.093), WHITE, bevel=0.001, segs=1, base=True, name="cab-cross"))
P(rbox((0.03, 0.1, 0.003), (CX, 1.39, -0.093), WHITE, bevel=0.001, segs=1, base=True, name="cab-cross"))
P(rbox((0.02, 0.07, 0.02), (CX + 0.13, 1.3, -0.095), BUCKLE, bevel=0.005, base=True, name="cab-handle"))
P(bar([(CX, 0.98, 0.07), (CX, 0.98, -0.04), (CX, 0.93, -0.06)], 0.008, GALV, bend=0.02, sides=8, name="hook"))
# The rescue bag: a red holdall hung from the hook by its two straps, white reflective bands round it.
bag = lathe([(0.0, -0.2), (0.09, -0.2), (0.11, -0.185), (0.115, -0.16), (0.115, 0.16), (0.11, 0.185), (0.09, 0.2), (0.0, 0.2)],
            RED, segments=24, name="bag", axis="X")
bag.location = g(CX, 0.8, -0.075)
bpy.ops.object.select_all(action="DESELECT")
bag.select_set(True)
bpy.context.view_layer.objects.active = bag
bpy.ops.object.transform_apply(location=True)
P(bag)
for s in (-1, 1):
    P(bar([(CX + s * 0.12, 0.88, -0.075), (CX + s * 0.04, 0.95, -0.07), (CX, 0.965, -0.065)], 0.007, STRAP, bend=0.03, sides=6, name="bag-strap"))
    band = lathe([(0.117, s * 0.1 - 0.02), (0.119, s * 0.1 - 0.015), (0.119, s * 0.1 + 0.015), (0.117, s * 0.1 + 0.02)], WHITE, segments=24, name="bag-band", axis="X")
    band.location = g(CX, 0.8, -0.075)
    bpy.ops.object.select_all(action="DESELECT")
    band.select_set(True)
    bpy.context.view_layer.objects.active = band
    bpy.ops.object.transform_apply(location=True)
    P(band)
P(rbox((0.16, 0.012, 0.03), (CX, 0.913, -0.075), STRAP, bevel=0.004, segs=1, base=True, name="bag-handle"))

item = node("station", parts, angle=40)
library_item(ITEM, [item], ao_floor=0.42, ao_distance=0.3)

"""Compact tracked glazing robot holding a pane, modelled in Blender for the library (npm run
blender-model -- glazing-robot).

A walk-behind vacuum lifter on rubber tracks (lugged bands round sprocket, idler and rollers),
its moulded orange chassis with the battery and pump housing at the back (vents, beacon), four
outriggers swung out and jacked down on round pads, a slewing mast with a telescopic boom and its
lift ram, the tilt head with an H frame and four rubber vacuum pads, hoses from the blue vacuum
unit, the walk-behind tiller with its control box, and the 10 x 5 ft pane on the pads, its bottom
0.38 m up.

    ~/.venvs/bpy/bin/python scripts/blender/library/glazing-robot.py OUT_DIR
"""
import math
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import bpy  # noqa: E402
from mathutils import Matrix, Vector  # noqa: E402
from lib import (bar, cylinder, g, lathe, library_item, mat, member, node, panel, rbox,  # noqa: E402
                 reset, sphere, to_mesh)

ITEM = dict(
    id="glazing-robot",
    name="Glazing robot, compact tracked (600 kg vacuum lifter, 4-pad head, outriggers set) holding a 10 × 5 ft pane",
    category="Cranes & lifts",
    keywords="glazing robot glass robot glazing manipulator vacuum lifter glass installation curtain wall glazier window "
    "install panel lifter compact tracked lifter suction pads pane glass handling",
    size=(3.05, 1.9, 2.77),
)

reset()
FT = 0.3048

ORANGE = mat("paint", 0xe8641b, 0.45, 0.15)
DARK = mat("dark", 0x2b2d30, 0.6, 0.35)
GREY = mat("steel", 0x8c9298, 0.4, 0.7)
CHROME = mat("chrome", 0xc9ced3, 0.18, 0.95)
RUBBER = mat("rubber", 0x18191b, 0.9)
BLUE = mat("vacuum", 0x1f4f9a, 0.45, 0.1)
WHITE = mat("label", 0xe9ecef, 0.5)
RED = mat("stop", 0xc4161c, 0.4)
AMBER = mat("beacon", 0xffa31a, 0.3, emit=0xff9a10, strength=0.6)
GLASS = mat("glass", 0x8fb8c2, 0.05, 0.2, alpha=0.42)

parts = []
P = parts.append


def band(points, x, width, thickness, material, name="band"):
    """A closed loop of points in the game's ( z, y ), swept as a flat band `width` across x and
    `thickness` thick: a rubber track."""
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "2D"
    cu.fill_mode = "NONE"
    cu.extrude = width / 2 - thickness / 2
    cu.bevel_depth = thickness / 2
    cu.bevel_resolution = 1
    sp = cu.splines.new("POLY")
    sp.points.add(len(points) - 1)
    for p, (z, y) in zip(sp.points, points):
        p.co = (-z, y, 0, 1)
    sp.use_cyclic_u = True
    o = bpy.data.objects.new(name, cu)
    cu.materials.append(material)
    bpy.context.scene.collection.objects.link(o)
    o.matrix_world = Matrix(((0, 0, 1, x), (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
    o = to_mesh(o)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return o


def stadium(z0, z1, yc, r, steps=10):
    """A stadium's outline in ( z, y ): straight top and bottom, round ends of radius r."""
    pts = []
    for i in range(steps + 1):  # round the back end, bottom to top
        a = -math.pi / 2 + math.pi * i / steps
        pts.append((z1 + r * math.cos(a), yc + r * math.sin(a)))
    for i in range(steps + 1):  # round the front end, top to bottom
        a = math.pi / 2 + math.pi * i / steps
        pts.append((z0 + r * math.cos(a), yc + r * math.sin(a)))
    return pts


def wheel(x, y, z, r, w, material, hub=GREY, name="wheel", spokes=0):
    out = [cylinder(r, w, (x, y, z), material, axis="X", verts=24, name=name)]
    out.append(cylinder(r * 0.45, w + 0.02, (x, y, z), hub, axis="X", verts=16, name=name + "-hub"))
    for i in range(spokes):
        a = 2 * math.pi * i / spokes
        out.append(cylinder(r * 0.12, w + 0.012, (x, y + 0.62 * r * math.sin(a), z + 0.62 * r * math.cos(a)), DARK, axis="X", verts=8, name="hole"))
    return out


# --- undercarriage: two rubber tracks ---
GAUGE, SHOE, TR = 0.73, 0.22, 0.17  # track centres, width, end radius
TZ0, TZ1, TYC = -0.66, 0.66, 0.025 + TR
for s in (-1, 1):
    x = s * GAUGE / 2
    P(band(stadium(TZ0, TZ1, TYC, TR - 0.02, 12), x, SHOE, 0.04, RUBBER, "track"))
    # Lugs across the track, top and bottom runs and round the ends.
    n = 12
    for i in range(n):
        z = TZ0 + (TZ1 - TZ0) * (i + 0.5) / n
        P(rbox((SHOE - 0.02, 0.025, 0.045), (x, 0.0, z), RUBBER, bevel=0.006, segs=1, base=True, name="lug"))
        P(rbox((SHOE - 0.02, 0.025, 0.045), (x, TYC + TR - 0.002, z), RUBBER, bevel=0.006, segs=1, base=True, name="lug"))
    for zc, sign in ((TZ0, -1), (TZ1, 1)):
        for k in (1, 2, 3):
            ang = math.pi / 2 - k * math.pi / 4  # round the end, from the top down
            zz = zc + sign * (TR + 0.008) * math.cos(ang)
            yy = TYC + (TR + 0.008) * math.sin(ang)
            P(rbox((SHOE - 0.02, 0.025, 0.045), (x, yy, zz), RUBBER, bevel=0.006, segs=1, name="lug", rot=(sign * (math.pi / 2 - ang), 0, 0)))
    # Sprocket at the back, idler at the front, rollers between, inside the loop; the track frame.
    parts.extend(wheel(x, TYC, TZ1, TR - 0.05, SHOE - 0.07, DARK, GREY, "sprocket", spokes=5))
    parts.extend(wheel(x, TYC, TZ0, TR - 0.05, SHOE - 0.07, DARK, GREY, "idler", spokes=4))
    for z in (-0.3, 0.0, 0.3):
        parts.extend(wheel(x, 0.115, z, 0.06, SHOE - 0.09, GREY, DARK, "roller"))
    P(panel([(TZ0 + 0.08, 0.12), (TZ1 - 0.08, 0.12), (TZ1 - 0.12, 0.3), (TZ0 + 0.12, 0.3)], x - 0.05, x + 0.05, DARK, bevel=0.012, name="track-frame"))
P(rbox((GAUGE - SHOE + 0.02, 0.22, 0.9), (0, 0.15, 0.0), DARK, bevel=0.02, base=True, name="carbody"))

# --- chassis: a moulded orange body, the battery and pump housing behind ---
BODY = [(-0.62, 0.40), (0.86, 0.40), (0.86, 0.80), (0.80, 0.86, 0.86, 0.86), (-0.44, 0.86), (-0.62, 0.70, -0.62, 0.86)]
P(panel(BODY, -0.44, 0.44, ORANGE, bevel=0.03, name="body"))
P(rbox((0.80, 0.02, 0.52), (0, 0.855, 0.14), DARK, bevel=0.004, base=True, name="deck"))
P(rbox((0.80, 0.40, 0.38), (0, 0.84, 0.63), DARK, bevel=0.035, step=0.1, base=True, name="housing"))
for i in range(5):
    P(rbox((0.5, 0.02, 0.012), (0, 0.92 + i * 0.05, 0.825), RUBBER, bevel=0.003, segs=1, base=True, name="vent"))
P(rbox((0.24, 0.1, 0.008), (0.0, 0.62, 0.862), WHITE, bevel=0.002, segs=1, base=True, name="plate"))
# Beacon.
P(cylinder(0.045, 0.03, (0.28, 1.255, 0.72), DARK, axis="Y", verts=16, name="beacon-base"))
P(cylinder(0.035, 0.07, (0.28, 1.305, 0.72), AMBER, axis="Y", verts=16, name="beacon", r2=0.028))

# --- outriggers: arms swung out from the corners, jacks down on pads ---
for s in (-1, 1):
    for zz in (-0.5, 0.72):
        out = -1 if zz < 0 else 1
        hinge = (s * 0.44, 0.66, zz)
        foot = (s * 0.95, 0.56, zz + out * 0.36)
        P(cylinder(0.055, 0.12, (s * 0.44, 0.66, zz), DARK, axis="Y", verts=16, name="hinge"))
        P(member(hinge, foot, 0.09, 0.1, ORANGE, bevel=0.012, name="arm"))
        # The jack: its barrel up through the arm's end, the rod down to a ball and a pad.
        fx, fz = foot[0], foot[2]
        P(cylinder(0.045, 0.42, (fx, 0.42, fz), DARK, axis="Y", verts=16, name="jack"))
        P(cylinder(0.05, 0.03, (fx, 0.64, fz), GREY, axis="Y", verts=16, name="jack-cap"))
        P(cylinder(0.026, 0.12, (fx, 0.17, fz), CHROME, axis="Y", verts=12, name="jack-rod"))
        P(sphere(0.035, (fx, 0.085, fz), GREY, segs=12, rings=8, name="ball"))
        pad = lathe([(0.0, 0.0), (0.1, 0.0), (0.1, 0.035), (0.085, 0.05), (0.03, 0.06), (0.0, 0.06)], RUBBER, segments=24, name="pad", axis="Y")
        pad.location = g(fx, 0, fz)
        bpy.ops.object.select_all(action="DESELECT")
        pad.select_set(True)
        bpy.context.view_layer.objects.active = pad
        bpy.ops.object.transform_apply(location=True)
        P(pad)

# --- slewing mast, telescopic boom, lift ram ---
MZ = -0.3
P(cylinder(0.21, 0.05, (0, 0.885, MZ), DARK, axis="Y", verts=32, name="slew-ring"))
P(cylinder(0.17, 0.05, (0, 0.935, MZ), ORANGE, axis="Y", verts=32, name="turret"))
P(member((0, 0.95, MZ), (0, 1.72, MZ), 0.22, 0.24, ORANGE, bevel=0.025, name="mast"))
TOP = (0, 1.72, MZ)
P(cylinder(0.075, 0.30, TOP, DARK, axis="X", verts=20, name="boom-pivot"))
HEAD = (0, 1.30, -1.33)
v = Vector(HEAD) - Vector(TOP)
mid = Vector(TOP) + v * 0.62
P(member(TOP, tuple(mid), 0.2, 0.2, ORANGE, bevel=0.02, name="boom"))
P(member(tuple(Vector(TOP) + v * 0.55), HEAD, 0.15, 0.15, GREY, bevel=0.012, name="boom-inner"))
# Ram: a bracket on the mast's front, the barrel, its chrome rod up to the boom's underside.
RAM_A = (0, 1.02, MZ - 0.13)
RAM_B = tuple(Vector(TOP) + v * 0.6 + Vector((0, -0.12, 0)))
P(rbox((0.16, 0.12, 0.08), (0, 0.97, MZ - 0.14), DARK, bevel=0.01, base=True, name="ram-bracket"))
rv = Vector(RAM_B) - Vector(RAM_A)
P(bar([RAM_A, tuple(Vector(RAM_A) + rv * 0.62)], 0.05, DARK, sides=16, name="ram"))
P(bar([tuple(Vector(RAM_A) + rv * 0.55), RAM_B], 0.024, CHROME, sides=12, name="ram-rod"))
P(cylinder(0.035, 0.18, RAM_B, DARK, axis="X", verts=12, name="ram-pin"))

# --- tilt head, H frame, pads, hoses, vacuum unit ---
ZF = -1.44  # the frame's plane
P(cylinder(0.08, 0.22, HEAD, DARK, axis="X", verts=20, name="head-pivot"))
P(rbox((0.28, 0.30, 0.14), (0, 1.16, -1.40), DARK, bevel=0.02, base=True, name="rotator"))
P(cylinder(0.12, 0.05, (0, 1.30, -1.46), GREY, axis="Z", verts=24, name="turntable"))
P(rbox((1.42, 0.08, 0.08), (0, 1.15, ZF), DARK, bevel=0.01, name="h-beam"))
for s in (-1, 1):
    P(rbox((0.08, 0.84, 0.08), (s * 0.65, 1.15, ZF), DARK, bevel=0.01, name="h-leg"))
    for y in (0.85, 1.45):
        # A pad: a stem, a dished back and its rubber lip against the glass.
        P(cylinder(0.03, 0.05, (s * 0.65, y, ZF - 0.05), GREY, axis="Z", verts=12, name="stem"))
        P(cylinder(0.12, 0.03, (s * 0.65, y, ZF - 0.085), DARK, axis="Z", verts=24, r2=0.06, name="pad-back"))
        P(cylinder(0.15, 0.022, (s * 0.65, y, ZF - 0.11), RUBBER, axis="Z", verts=28, r2=0.13, name="pad-lip"))
        # Its hose from the vacuum unit, round to the back of the pad.
        P(bar([(0.3 + 0.08 * s, 1.18, -1.36), (s * 0.45, (1.18 + y) / 2, -1.36), (s * 0.65, y, -1.40), (s * 0.65, y, ZF - 0.03)],
              0.011, RUBBER, bend=0.08, sides=8, name="hose"))
P(rbox((0.22, 0.26, 0.13), (0.3, 1.08, -1.34), BLUE, bevel=0.02, base=True, name="vacuum"))
P(cylinder(0.035, 0.012, (0.3, 1.26, -1.405), WHITE, axis="Z", verts=16, name="gauge"))

# --- tiller and controls at the back ---
for s in (-1, 1):
    P(cylinder(0.03, 0.06, (s * 0.3, 0.84, 0.84), DARK, axis="X", verts=12, name="tiller-hinge"))
P(bar([(-0.3, 0.84, 0.84), (-0.3, 1.04, 1.10), (0.3, 1.04, 1.10), (0.3, 0.84, 0.84)], 0.02, DARK, bend=0.06, sides=12, name="tiller"))
for s in (-1, 1):
    P(cylinder(0.027, 0.14, (s * 0.2, 1.04, 1.10), RUBBER, axis="X", verts=12, name="grip"))
P(rbox((0.32, 0.11, 0.17), (0, 0.93, 1.03), DARK, bevel=0.015, base=True, name="controls", rot=(0.5, 0, 0)))
P(cylinder(0.02, 0.05, (-0.07, 1.07, 1.02), RUBBER, axis="Y", verts=10, name="joystick"))
P(sphere(0.024, (-0.07, 1.1, 1.02), RUBBER, segs=10, rings=6, name="knob"))
P(cylinder(0.03, 0.03, (0.08, 1.05, 1.02), RED, axis="Y", verts=14, name="estop", r2=0.026))

robot = node("robot", parts, angle=40)

# The pane, 10 x 5 ft, its bottom 0.38 m up, on the pads (exported apart: no AO on it, none from it).
pane = rbox((10 * FT, 5 * FT, 0.012), (0, 0.38, ZF - 0.127), GLASS, bevel=0.002, segs=1, base=True, name="pane")
pane.name = "pane"
library_item(ITEM, [robot], plain=[pane], ao_floor=0.4, ao_distance=0.35)

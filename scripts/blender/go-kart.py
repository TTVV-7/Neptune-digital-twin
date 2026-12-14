"""World Drive's go-kart (src/kart.js), modelled in Blender: the same kart, to the same sizes, with
moulded bodywork, bent steel tubes and proper wheels; its driver is the rides' figure (figure.py).

    python scripts/blender/go-kart.py OUT_DIR
    node scripts/pack-ride-art.mjs OUT_DIR/go-kart.glb

Nodes: body (all that's fixed), wheel_front and
wheel_rear (each at its axle's middle, its outside toward +x; the left ones are mirrored).
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import (bake_ao, blob, box, bent, cylinder, decimate, export, g, lathe, mat, node, panel, plan, reset,
                 rounded_rect, shoot, sphere, studio, subsurf, tube, apply_mods)
import bpy

OUT = sys.argv[-1]
reset()

FRONT_AXLE, REAR_AXLE = -0.5, 0.47
FRONT_TYRE = dict(radius=0.13, width=0.13, x=0.47)
REAR_TYRE = dict(radius=0.14, width=0.19, x=0.505)

PAINT = mat("paint", 0xff4a1c, 0.28, 0.1)
TRIM = mat("trim", 0xffd21f, 0.35)
ACCENT = mat("accent", 0xf2f4f6, 0.5)
STEEL = mat("steel", 0xc3c9cf, 0.25, 0.85)
ALLOY = mat("alloy", 0x9aa1a8, 0.4, 0.7)
DARK = mat("dark", 0x24272b, 0.6, 0.3)
CARBON = mat("carbon", 0x16181b, 0.35, 0.25)
SEAT = mat("seat", 0x1b1d21, 0.75)
RUBBER = mat("rubber", 0x141516, 0.92)
LETTERING = mat("lettering", 0xd9dde1, 0.8)
RIM = mat("rim", 0xe9edf1, 0.22, 0.75)
GLOVE = mat("glove", 0x202226, 0.8)
RED = mat("reflector", 0xd8231b, 0.3, emit=0x4a0703, strength=1)


def moulded(o, voxel=0.007, target=1000):
    """Plastic moulding: remeshed so every edge rounds over, smoothed, then thinned out."""
    r = o.modifiers.new("remesh", "REMESH")
    r.mode = "VOXEL"
    r.voxel_size = voxel
    s = o.modifiers.new("smooth", "CORRECTIVE_SMOOTH")
    s.iterations = 6
    s.use_only_smooth = True
    apply_mods(o)
    before = sum(len(p.vertices) - 2 for p in o.data.polygons)
    o = decimate(o, min(1, target / max(before, 1)))
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.shade_smooth()
    o["soft"] = True
    print("MOULDED", before, "->", sum(len(p.vertices) - 2 for p in o.data.polygons))
    return o


def clamp(t):
    return max(0.0, min(1.0, t))


body = []

# --- frame: rails, nerf bars, kingpins, cross members, axle, floor tray ---
y = 0.075
for side in (-1, 1):
    body.append(bent([(side * 0.16, y, -0.72), (side * 0.2, y, -0.45), (side * 0.3, y, -0.1), (side * 0.32, y, 0.35), (side * 0.3, y, 0.62)], 0.017, STEEL))
    body.append(bent([(side * 0.3, y, -0.35), (side * 0.52, 0.11, -0.3), (side * 0.55, 0.12, 0), (side * 0.52, 0.11, 0.3), (side * 0.32, y, 0.33)], 0.013, STEEL))
    body.append(tube((side * 0.22, y, FRONT_AXLE), (side * (FRONT_TYRE["x"] - 0.05), FRONT_TYRE["radius"], FRONT_AXLE), 0.014, STEEL))
for z in (-0.6, -0.3, 0.1, 0.55):
    body.append(tube((-0.3, y, z), (0.3, y, z), 0.014, STEEL))
body.append(tube((-REAR_TYRE["x"], REAR_TYRE["radius"], REAR_AXLE), (REAR_TYRE["x"], REAR_TYRE["radius"], REAR_AXLE), 0.02, DARK))
body.append(box((0.36, 0.01, 0.75), (0, 0.06, -0.3), DARK, bevel=0.003))

# --- bodywork, moulded ---
spoiler = plan(rounded_rect(0.94, 0.16, 0.07), 0.045, 0.14, -0.735, PAINT, bevel=0.02,
               warp=lambda x, yy, z: (x, yy + (min(0, z + 0.735) * 0.55 * clamp((yy - 0.045) / 0.095)), z))
body.append(moulded(spoiler))
body.append(plan(rounded_rect(0.9, 0.13, 0.06), 0.03, 0.05, -0.74, CARBON, bevel=0.008))

nose = panel([(-0.7, 0.07), (-0.7, 0.13), (-0.62, 0.2, -0.68, 0.19), (-0.42, 0.235, -0.5, 0.235), (-0.4, 0.07)], -0.3, 0.3, PAINT, bevel=0.025,
             warp=lambda x, yy, z: (x * (0.78 + 0.22 * clamp((z + 0.7) / 0.28)), yy, z))
body.append(moulded(nose))

shield = panel([(-0.5, 0.12), (-0.455, 0.41, -0.49, 0.3), (-0.42, 0.425), (-0.395, 0.14)], -0.22, 0.22, PAINT, bevel=0.015,
               warp=lambda x, yy, z: (x * (1 - 0.3 * clamp((yy - 0.15) / 0.27)), yy, z))
body.append(moulded(shield, voxel=0.006))
# The number plate and its disc, tilted back on the shield's face.
plate = box((0.21, 0.15, 0.008), (0, 0.28, -0.508), TRIM, bevel=0.03, segs=4, rot=(0.16, 0, 0))
body.append(plate)
body.append(cylinder(0.05, 0.004, (0, 0.28, -0.522), ACCENT, axis="Z", verts=32))

for side in (-1, 1):
    x0 = 0.34 if side > 0 else -0.595
    pod = panel([(-0.3, 0.07), (-0.3, 0.13), (-0.2, 0.225, -0.28, 0.21), (0.22, 0.245, 0.02, 0.25), (0.33, 0.2, 0.32, 0.24), (0.33, 0.07)], x0, x0 + 0.255, PAINT, bevel=0.025,
                warp=lambda x, yy, z, side=side: ((x - side * 0.06 * clamp((-0.12 - z) / 0.18)) if side * x > 0.5 else x, yy, z))
    body.append(moulded(pod))
    # The swoosh, a thin raised stripe on the pod's outside.
    sw = panel([(-0.26, 0.12), (0.3, 0.19, 0.0, 0.13), (0.31, 0.215), (-0.2, 0.15, 0.02, 0.17)], 0, 0.006, TRIM, bevel=0.0015)
    for v in sw.data.vertices:
        v.co.x = side * (0.592 + v.co.x)
    body.append(sw)
    body.append(box((0.12, 0.05, 0.012), (side * 0.46, 0.13, -0.318), CARBON, bevel=0.01, segs=3))

bumper = panel([(0.645, 0.075), (0.655, 0.17, 0.645, 0.14), (0.715, 0.215, 0.665, 0.21), (0.78, 0.185, 0.775, 0.215), (0.785, 0.075)], -0.56, 0.56, PAINT, bevel=0.025)
body.append(moulded(bumper))
for side in (-1, 1):
    body.append(panel([(0.665, 0.2), (0.695, 0.268, 0.675, 0.26), (0.775, 0.2)], side * 0.5 - 0.012, side * 0.5 + 0.012, PAINT, bevel=0.006))
body.append(box((0.86, 0.02, 0.006), (0, 0.17, 0.81), TRIM, bevel=0.002))
body.append(box((0.96, 0.04, 0.012), (0, 0.075, 0.806), CARBON, bevel=0.004))
for side in (-1, 1):
    body.append(cylinder(0.028, 0.006, (side * 0.36, 0.125, 0.808), RED, axis="Z", verts=20))

# --- seat and controls ---
seat_profile = [(0.02, -0.2), (0.15, -0.19), (0.19, -0.1), (0.2, 0.05), (0.19, 0.2), (0.175, 0.27)]
import bmesh
bm = bmesh.new()
rows = []
N = 20
for i in range(N + 1):
    a = math.pi * 0.5 + math.pi * i / N
    rows.append([bm.verts.new((r * math.sin(a), t, r * math.cos(a))) for r, t in seat_profile])
for i in range(N):
    for j in range(len(seat_profile) - 1):
        bm.faces.new((rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]))
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
me = bpy.data.meshes.new("seat")
bm.to_mesh(me)
seat = bpy.data.objects.new("seat", me)
bpy.context.scene.collection.objects.link(seat)
me.materials.append(SEAT)
# Shell thickness, then into place: turned back 0.35 rad about x at ( 0, 0.3, 0.3 ).
sol = seat.modifiers.new("solid", "SOLIDIFY")
sol.thickness = 0.012
apply_mods(seat)
from mathutils import Matrix, Euler
# The lathe's ( x, y, z ) is the game's: into Blender's frame, turned, moved.
to_b = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
turn = Matrix.Rotation(-0.35, 4, "X")
seat.data.transform(Matrix.Translation(g(0, 0.3, 0.3)) @ to_b @ turn)
body.append(seat)
body.append(box((0.34, 0.04, 0.3), (0, 0.12, 0.2), SEAT, bevel=0.015, segs=3))

body.append(tube((0, 0.08, -0.42), (0, 0.42, -0.2), 0.012, CARBON))
# Butterfly wheel: a rounded plate, two grips, a hub; tilted back toward the driver.
wheel_parts = [box((0.2, 0.012, 0.08), (0, 0, 0), CARBON, bevel=0.006, segs=2)]
for side in (-1, 1):
    pts = []
    for i in range(9):
        a = (-0.275 if side > 0 else 0.725) * math.pi + i / 8 * 0.55 * math.pi
        pts.append((0.115 * math.cos(a), 0.0, 0.115 * math.sin(a)))
    wheel_parts.append(bent(pts, 0.018, GLOVE))
wheel_parts.append(cylinder(0.03, 0.03, (0, 0, 0), TRIM, axis="Y", verts=20))
for o in wheel_parts:
    o.data.transform(Matrix.Translation(g(0, 0.44, -0.18)) @ Matrix.Rotation(1.0, 4, "X"))
body += wheel_parts
for x in (-0.08, 0.08):
    body.append(box((0.05, 0.1, 0.015), (x, 0.13, -0.6), STEEL, bevel=0.004, rot=(0.4, 0, 0)))

# --- engine ---
x = 0.31
body.append(sphere(0.075, (x, 0.2, 0.42), ALLOY, scale=(1, 1, 1.6)))
for i in range(6):
    body.append(cylinder(0.07, 0.01, (x, 0.27 + i * 0.02, 0.4), ALLOY, axis="Y", verts=24))
body.append(cylinder(0.045, 0.12, (x, 0.32, 0.4), DARK, axis="Y", verts=16))
body.append(sphere(0.016, (x, 0.41, 0.4), mat("plug", 0xd22a1e, 0.5), scale=(1, 1.8, 1)))
body.append(sphere(0.055, (x + 0.12, 0.28, 0.3), CARBON, scale=(1, 1, 2.1)))
body.append(cylinder(0.057, 0.03, (x + 0.12, 0.28, 0.3), TRIM, axis="Z", verts=24))
body.append(box((0.02, 0.18, 0.2), (x - 0.02, 0.14, REAR_AXLE), CARBON, bevel=0.008))
body.append(cylinder(0.085, 0.008, (x - 0.045, REAR_TYRE["radius"], REAR_AXLE), STEEL, verts=32))
body.append(cylinder(0.075, 0.008, (-0.25, REAR_TYRE["radius"], REAR_AXLE), STEEL, verts=32))
body.append(box((0.03, 0.05, 0.05), (-0.25, REAR_TYRE["radius"] + 0.06, REAR_AXLE - 0.02), TRIM, bevel=0.008))
body.append(bent([(x, 0.33, 0.36), (x + 0.08, 0.36, 0.26), (x + 0.17, 0.33, 0.32), (x + 0.17, 0.3, 0.48)], 0.018, STEEL))
body.append(sphere(0.048, (x + 0.17, 0.3, 0.6), STEEL, scale=(1, 1, 2.6)))
body.append(cylinder(0.024, 0.05, (x + 0.17, 0.3, 0.72), DARK, axis="Z", verts=16, r2=0.02))

# The driver is the rides' figure (figure.py), sat in the seat by the game.

# --- wheels ---
def wheel(name, radius, width, inner_ratio=0.62):
    half = width / 2
    inner = radius * inner_ratio
    sh = 0.032
    prof = [(inner, -half), (radius - sh, -half), (radius - sh * 0.45, -half + sh * 0.15), (radius - sh * 0.12, -half + sh * 0.55), (radius, -half + sh),
            (radius, half - sh), (radius - sh * 0.12, half - sh * 0.55), (radius - sh * 0.45, half - sh * 0.15), (radius - sh, half), (inner, half)]
    parts = [lathe(prof, RUBBER, 30, name + "_tyre")]
    ring = lathe([((inner + radius) / 2 - 0.004, half + 0.0005), ((inner + radius) / 2 + 0.004, half + 0.0005)], LETTERING, 30)
    parts.append(ring)
    rim_prof = [(inner * 0.98, -half * 0.9), (inner, -half * 0.85), (inner, half * 0.8), (inner * 1.04, half * 0.88), (inner * 0.92, half * 0.9), (inner * 0.9, half * 0.7), (inner * 0.9, -half * 0.8)]
    parts.append(lathe(rim_prof, RIM, 24))
    parts.append(lathe([(0.0, half * 0.6 + 0.012), (inner * 0.3, half * 0.6 + 0.01), (inner * 0.34, half * 0.45), (inner * 0.34, half * 0.2)], DARK, 20))
    parts.append(cylinder(inner * 0.14, 0.02, (half * 0.6 + 0.014, 0, 0), TRIM, verts=6))
    for i in range(6):
        a = i / 6 * math.pi * 2
        s = box((0.012, inner * 0.72, 0.02), (0, 0, 0), RIM, bevel=0.004)
        s.data.transform(Matrix.Translation(g(half * 0.6, 0, 0)) @ Matrix.Rotation(a, 4, "X") @ Matrix.Translation(g(0, inner * 0.5, 0)))
        parts.append(s)
    return node(name, parts, angle=50)


wf = wheel("wheel_front", FRONT_TYRE["radius"], FRONT_TYRE["width"])
wr = wheel("wheel_rear", REAR_TYRE["radius"], REAR_TYRE["width"])

body_node = node("body", body, angle=45)
nodes = [body_node, wf, wr]
bake_ao(nodes)
export(os.path.join(OUT, "go-kart.glb"), nodes)

# --- previews: wheels placed as the game places them ---
import copy
for side in (-1, 1):
    for src, t, z in ((wf, FRONT_TYRE, FRONT_AXLE), (wr, REAR_TYRE, REAR_AXLE)):
        c = src.copy()
        c.data = src.data
        bpy.context.scene.collection.objects.link(c)
        c.location = g(side * t["x"], t["radius"], z)
        c.scale.x = side
wf.hide_render = wr.hide_render = True
cam = studio()
shoot(cam, os.path.join(OUT, "go-kart-q.png"), (-2.0, 1.25, -2.2), (0, 0.3, 0), 50)
shoot(cam, os.path.join(OUT, "go-kart-rear.png"), (1.6, 1.3, 2.4), (0, 0.3, 0), 50)

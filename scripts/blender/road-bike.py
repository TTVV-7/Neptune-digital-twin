"""World Drive's road bike (src/drive-app/rides/bike.js), modelled in Blender: the same bike to the same
sizes (1.7 m long on 700c wheels, on y = 0, facing -z), its frame grown as one welded piece round the
tubes' centre lines (Blender's skin modifier) in aero sections, a shaped saddle, the drivetrain, and
deep carbon wheels. Its fork, bars and cranks, which move, are the game's own; so is its rider (the
rides' figure in cycling kit, figure.py).

    python scripts/blender/road-bike.py OUT_DIR
    node scripts/pack-ride-art.mjs OUT_DIR/road-bike.glb

Nodes: frame (all that's fixed: the Garage repaints its "paint") and wheel (at its axle, both wheels).
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import apply_mods, bake_ao, box, cylinder, export, g, lathe, mat, node, reset, shoot, studio
import bpy
import bmesh
from mathutils import Matrix

OUT = sys.argv[-1]
reset()

WHEEL = 0.34
FRONT_AXLE, REAR_AXLE = -0.5, 0.5
BB = (0, 0.28, 0.04)

PAINT = mat("paint", 0xe6262e, 0.28, 0.35)
WHITE = mat("white", 0xf4f6f8, 0.4)
CARBON = mat("carbon", 0x141518, 0.35, 0.4)
ALLOY = mat("alloy", 0x9aa1a8, 0.3, 0.85)
CHAIN = mat("chain", 0x55595e, 0.4, 0.7)
SADDLE = mat("saddle", 0x101114, 0.55)
BOTTLE = mat("bottle", 0x2ec4b6, 0.5)
RUBBER = mat("rubber", 0x17181a, 0.9)
RIM = mat("rim", 0x1c1e22, 0.35, 0.5)
LOGO = mat("logo", 0xf4f6f8, 0.4)


def skinned(name, pts, edges, material, sub=1):
    """A body grown round a stick figure: pts ( at, ( across, in its plane ) ), edges by index."""
    me = bpy.data.meshes.new(name)
    me.from_pydata([g(*p[0]) for p in pts], edges, [])
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    o.modifiers.new("skin", "SKIN")
    for i, p in enumerate(pts):
        r = p[1] if isinstance(p[1], tuple) else (p[1], p[1])
        me.skin_vertices[0].data[i].radius = r
    me.skin_vertices[0].data[0].use_root = True
    m = o.modifiers.new("sub", "SUBSURF")
    m.levels = sub
    o.data.materials.append(material)
    apply_mods(o)
    bpy.ops.object.shade_smooth()
    o["soft"] = True
    return o


def tube(a, b, r, material, verts=12):
    """A round tube from a to b."""
    from mathutils import Vector
    A, B = g(*a), g(*b)
    d = B - A
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=d.length)
    o = bpy.context.active_object
    o.rotation_mode = "QUATERNION"
    o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized())
    o.location = (A + B) / 2
    bpy.ops.object.transform_apply(location=True, rotation=True)
    o.data.materials.append(material)
    return o


# --- the frame: one welded piece ---
seat_top, cluster, head_top, head_bottom = (0, 0.905, 0.18), (0, 0.86, 0.17), (0, 0.9, -0.38), (0, 0.72, -0.43)
pts = [
    (BB, (0.034, 0.036)),                         # 0 the bottom bracket shell
    (seat_top, (0.016, 0.022)),                   # 1 the seat tube's top
    (cluster, (0.019, 0.026)),                    # 2 where the top tube and stays meet it
    (head_top, (0.024, 0.028)),                   # 3
    (head_bottom, (0.026, 0.032)),                # 4
    ((-0.062, WHEEL, REAR_AXLE), (0.008, 0.012)), # 5 the dropouts
    ((0.062, WHEEL, REAR_AXLE), (0.008, 0.012)),  # 6
    ((-0.035, 0.29, 0.1), (0.012, 0.018)),        # 7 the chainstays leaving the shell
    ((0.035, 0.29, 0.1), (0.012, 0.018)),         # 8
    ((-0.022, 0.82, 0.2), (0.01, 0.013)),         # 9 the seatstays leaving the seat tube
    ((0.022, 0.82, 0.2), (0.01, 0.013)),          # 10
    ((0, 0.6, 0.12), (0.017, 0.027)),             # 11 the seat tube's middle
    ((0, 0.52, -0.2), (0.02, 0.033)),             # 12 the down tube's middle
]
edges = [(0, 11), (11, 2), (2, 1), (2, 3), (3, 4), (4, 12), (12, 0), (0, 7), (7, 5), (0, 8), (8, 6), (2, 9), (9, 5), (2, 10), (10, 6)]
frame = skinned("frame", pts, edges, PAINT)
parts = [frame]
# White bands round the seat tube and down tube.
for a, b, r in (((0, 0.74, 0.137), (0, 0.78, 0.146), 0.03), ((0, 0.6, -0.31), (0, 0.47, -0.2), 0.036)):
    t = tube(a, b, r, WHITE, 16)
    t.scale.x = 0.62
    bpy.ops.object.transform_apply(scale=True)
    parts.append(t)
# The seatpost and the saddle: a narrow nose to a wide back, dished a little.
parts.append(tube((0, 0.9, 0.18), (0, 0.99, 0.205), 0.0135, CARBON))
saddle = skinned("saddle", [((0, 1.0, 0.1), (0.02, 0.017)), ((0, 1.003, 0.16), (0.032, 0.02)), ((0, 1.006, 0.22), (0.064, 0.024)),
                            ((0, 1.004, 0.268), (0.07, 0.021))], [(0, 1), (1, 2), (2, 3)], SADDLE)
parts.append(saddle)
# The drivetrain: chainrings, the cassette, the chain, the derailleurs.
ring = bpy.data.objects.new("ring", None)
for r_, x in ((0.1, 0.065), (0.078, 0.058)):
    bpy.ops.mesh.primitive_torus_add(major_radius=r_, minor_radius=0.006, major_segments=40, minor_segments=6)
    t = bpy.context.active_object
    t.rotation_euler = (0, math.pi / 2, 0)
    t.location = g(x, BB[1], BB[2])
    bpy.ops.object.transform_apply(location=True, rotation=True)
    t.data.materials.append(ALLOY)
    parts.append(t)
for i in range(4):
    a = i / 4 * math.pi * 2 + 0.4
    parts.append(tube((0.066, BB[1], BB[2]), (0.066, BB[1] + math.cos(a) * 0.095, BB[2] + math.sin(a) * 0.095), 0.008, CARBON, 6))
for k in range(6):
    parts.append(cylinder(0.05 - k * 0.004, 0.004, (0.06 + k * 0.006, WHEEL, REAR_AXLE), ALLOY, verts=20))
parts.append(tube((0.065, BB[1] + 0.1, BB[2]), (0.07, WHEEL + 0.045, REAR_AXLE), 0.005, CHAIN, 5))
parts.append(tube((0.065, BB[1] - 0.1, BB[2]), (0.07, WHEEL - 0.08, REAR_AXLE + 0.02), 0.005, CHAIN, 5))
parts.append(box((0.02, 0.1, 0.04), (0.08, WHEEL - 0.07, REAR_AXLE + 0.01), CARBON, bevel=0.006, rot=(0.3, 0, 0)))
parts.append(box((0.02, 0.03, 0.06), (0.045, 0.43, 0.09), CARBON, bevel=0.006))
parts.append(box((0.06, 0.03, 0.03), (0, 0.6, 0.34), CARBON, bevel=0.006))
# A bottle in its cage on the down tube.
bottle = skinned("bottle", [((0, 0.5, -0.215), (0.033, 0.033)), ((0, 0.67, -0.315), (0.033, 0.033)), ((0, 0.7, -0.333), (0.014, 0.014))],
                 [(0, 1), (1, 2)], BOTTLE)
parts.append(bottle)
frame_node = node("frame", parts, angle=40)


# --- a wheel: a thin tyre, a deep carbon rim with a logo band, bladed spokes to the hub ---
def wheel(name):
    r_tyre = 0.012
    parts = []
    bpy.ops.mesh.primitive_torus_add(major_radius=WHEEL - r_tyre, minor_radius=r_tyre, major_segments=64, minor_segments=8)
    t = bpy.context.active_object
    t.rotation_euler = (0, math.pi / 2, 0)
    bpy.ops.object.transform_apply(rotation=True)
    t.data.materials.append(RUBBER)
    parts.append(t)
    depth = 0.06
    prof = [(WHEEL - 0.02, -0.0105), (WHEEL - depth * 0.5, -0.013), (WHEEL - depth, -0.008), (WHEEL - depth - 0.004, 0),
            (WHEEL - depth, 0.008), (WHEEL - depth * 0.5, 0.013), (WHEEL - 0.02, 0.0105)]
    parts.append(lathe(prof, RIM, 64, name + "_rim"))
    for s in (-1, 1):
        band = lathe([(WHEEL - 0.05, s * 0.0128), (WHEEL - 0.04, s * 0.0132)], LOGO, 64)
        parts.append(band)
    parts.append(lathe([(0.016, -0.04), (0.02, -0.035), (0.02, 0.035), (0.016, 0.04)], ALLOY, 16))
    for i in range(20):
        a = i / 20 * math.pi * 2
        side = 1 if i % 2 else -1
        s_ = box((0.0012, WHEEL - depth - 0.02, 0.005), (0, 0, 0), ALLOY)
        lean = math.atan2(side * 0.02, WHEEL - depth - 0.02)
        s_.data.transform(Matrix.Rotation(a, 4, "X") @ Matrix.Translation(g(side * 0.012, (WHEEL - depth) / 2, 0)) @ Matrix.Rotation(-lean, 4, "Y"))
        parts.append(s_)
    return node(name, parts, angle=40)


wh = wheel("wheel")
nodes = [frame_node, wh]
bake_ao(nodes)
export(os.path.join(OUT, "road-bike.glb"), nodes)

for axle in (FRONT_AXLE, REAR_AXLE):
    c = wh.copy()
    c.data = wh.data
    bpy.context.scene.collection.objects.link(c)
    c.location = g(0, WHEEL, axle)
wh.hide_render = True
cam = studio()
shoot(cam, os.path.join(OUT, "bike-q.png"), (-1.9, 1.3, -1.9), (0, 0.55, 0), 45)
shoot(cam, os.path.join(OUT, "bike-side.png"), (3.2, 0.6, 0), (0, 0.5, 0), 40)
shoot(cam, os.path.join(OUT, "bike-detail.png"), (0.7, 0.75, 0.5), (0, 0.5, 0.05), 45)

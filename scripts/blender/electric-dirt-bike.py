"""The small electric dirt bike, made from J6unh's petrol one (CC BY, Sketchfab
f714069db8b24d04b44f68f6fa8a1cac, a plain CAD model with no badge on it).

    python electric-dirt-bike.py SOURCE.glb OUT.glb

Its engine, gearbox and exhaust are taken out, and a battery box, an electric motor and a cradle to
hold them put in; its many bolts are left out, its densest pieces thinned, and it's painted again
(orange, black rims and seat, white panels). Then scripts/add-drive-car.mjs --file makes it a ride
(docs/world-drive.md has the line).

The source's own frame is kept: its front toward +x, z up, its middle at y = MID, in units of which
its length is about 157.
"""
import math
import sys

import bpy
import bmesh
from mathutils import Vector

SOURCE, OUT = sys.argv[-2:]
MID = -45.0

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SOURCE)
meshes = [o for o in bpy.data.objects if o.type == "MESH"]
bpy.ops.object.select_all(action="DESELECT")
for o in meshes:
    m = o.matrix_world.copy()
    o.parent = None
    o.matrix_world = m
    o.select_set(True)
bpy.context.view_layer.objects.active = meshes[0]
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for o in meshes:
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    bm.to_mesh(o.data)
    bm.free()
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.mesh.separate(type="LOOSE")
bpy.ops.object.mode_set(mode="OBJECT")
for o in list(bpy.data.objects):
    if o.type != "MESH":
        bpy.data.objects.remove(o)


def srgb(h):
    c = [((h >> s) & 255) / 255 for s in (16, 8, 0)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c)


def mat(name, colour, rough, metal=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*srgb(colour), 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    return m


ORANGE = mat("Orange", 0xFF5F00, 0.42)
WHITE = mat("White", 0xF1F1EE, 0.45)
BLACK = mat("Black", 0x17181A, 0.55)
SEAT = mat("Seat", 0x1E1F22, 0.85)
RUBBER = mat("Tyre", 0x1B1B1C, 0.92)
RIM = mat("Rim", 0x1A1B1E, 0.35, 0.4)
ALLOY = mat("Alloy", 0xB9BDC2, 0.4, 0.55)
STEEL = mat("Steel", 0x8B9096, 0.4, 0.6)
CASE = mat("Battery case", 0x2A2D31, 0.5)

# What each of the source's colours becomes.
PAINT = {
    "color_0": RIM, "color_10988977": ALLOY, "color_12561038": BLACK, "color_14077624": WHITE, "color_15277357": STEEL,
    "color_16448250": WHITE, "color_2828838": RUBBER, "color_2829873": SEAT, "color_4634441": ORANGE, "color_6383466": BLACK,
}


def box_of(o):
    pts = [v.co for v in o.data.vertices]
    return [min(p[i] for p in pts) for i in range(3)], [max(p[i] for p in pts) for i in range(3)]


def drop(o):
    bpy.data.objects.remove(o, do_unlink=True)


# The engine's room: under the tank, between the swingarm's pivot and the front wheel.
def in_engine(x, z):
    return -12 < x < 27 and z < 15 + max(0, x - 12) * 0.2


frame, front, tyres = None, [], []
for o in list(bpy.data.objects):
    lo, hi = box_of(o)
    size = max(hi[i] - lo[i] for i in range(3))
    kind = o.data.materials[0].name
    mid = [(lo[i] + hi[i]) / 2 for i in range(3)]
    if len(o.data.polygons) > 40000 and kind == "color_10988977":
        frame = o
        continue
    wheel = mid[2] < 6 and (mid[0] < -38 or mid[0] > 36)
    exhaust = kind == "color_6383466" and size > 15
    pegs = kind == "color_2829873" and mid[2] < -8
    if exhaust or size < (3.5 if wheel else 2.5) or (in_engine(mid[0], mid[2]) and not pegs and kind != "color_4634441"):
        drop(o)
        continue
    # A screw's thread inside the steering head, tens of thousands of triangles nobody sees; and the
    # back wheel's rim and spokes, too dense to thin well (the front's stand in for them, below).
    if (kind == "color_12561038" and len(o.data.polygons) > 40000) or (kind in ("color_0", "color_15277357") and size > 25 and mid[0] < 0):
        drop(o)
        continue
    # The disc brakes are steel, not the rims' colour.
    o.data.materials[0] = STEEL if kind == "color_0" and size < 25 else PAINT[kind]
    if kind in ("color_0", "color_15277357") and size > 25:
        front.append(o)
    if kind == "color_2828838":
        tyres.append(o)

# The frame, engine and swingarm are one piece in the source: what's in the engine's room is cut out.
bm = bmesh.new()
bm.from_mesh(frame.data)
bmesh.ops.delete(bm, geom=[f for f in bm.faces if in_engine(*(lambda c: (c.x, c.z))(f.calc_center_median()))], context="FACES")
bm.to_mesh(frame.data)
bm.free()
frame.data.materials[0] = ALLOY


# The back wheel's rim and spokes: the front's again, in the back tyre's size.
FRONT, REAR = (54.0, -14.25, 19.4), (-54.5, -14.9, 17.75)
for o in front:
    copy = o.copy()
    copy.data = o.data.copy()
    bpy.context.scene.collection.objects.link(copy)
    k = REAR[2] / FRONT[2]
    for v in copy.data.vertices:
        v.co = Vector((REAR[0] + (v.co.x - FRONT[0]) * k, MID + (v.co.y - MID) * 1.3, REAR[1] + (v.co.z - FRONT[1]) * k))
# A small bike's tyres are fat for their size.
for o in tyres:
    for v in o.data.vertices:
        v.co.y = MID + (v.co.y - MID) * (1.18 if v.co.x < 0 else 1.12)


# --- What goes in the engine's place -----------------------------------------------------------

def add(name, bm, material, bevel=0.0, smooth=True):
    me = bpy.data.meshes.new(name)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    me.materials.append(material)
    if bevel:
        m = o.modifiers.new("bevel", "BEVEL")
        m.width, m.segments, m.limit_method = bevel, 3, "ANGLE"
    for f in me.polygons:
        f.use_smooth = smooth
    return o


def slab(name, outline, half, material, bevel=0.0, at=0.0):
    """A side profile of ( x, z ) points, `half` wide each way from the middle (or from `at`)."""
    bm = bmesh.new()
    a = [bm.verts.new((x, MID + at - half, z)) for x, z in outline]
    b = [bm.verts.new((x, MID + at + half, z)) for x, z in outline]
    bm.faces.new(a)
    bm.faces.new(b[::-1])
    for i in range(len(a)):
        j = (i + 1) % len(a)
        bm.faces.new((a[i], b[i], b[j], a[j]))
    return add(name, bm, material, bevel)


def tube(name, pts, radius, material):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth, cu.bevel_resolution, cu.use_fill_caps, cu.resolution_u = radius, 3, True, 5
    sp = cu.splines.new("BEZIER")
    sp.bezier_points.add(len(pts) - 1)
    for bp, p in zip(sp.bezier_points, pts):
        bp.co = p
        bp.handle_left_type = bp.handle_right_type = "AUTO"
    o = bpy.data.objects.new(name, cu)
    bpy.context.scene.collection.objects.link(o)
    cu.materials.append(material)
    return o


def drum(name, x, z, radius, y0, y1, material, bevel=0.5, sides=40):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=sides, radius1=radius, radius2=radius, depth=abs(y1 - y0))
    for v in bm.verts:
        v.co = Vector((x + v.co.x, MID + (y0 + y1) / 2 + v.co.z, z + v.co.y))
    return add(name, bm, material, bevel)


# The battery: a finned black box filling the frame, a white panel with a bolt on each side of it.
slab("battery", [(-4, 14), (17, 17), (21, 9), (16, -10), (-1, -10), (-6, 2)], 6.0, CASE, 1.0)
for i in range(5):
    z = -7.5 + i * 2.6
    slab(f"fin-{i}", [(1.5, z), (16.6 + i * 0.75, z), (16.8 + i * 0.75, z + 1.1), (1.5, z + 1.1)], 6.8, BLACK, 0.25)
BOLT = [(8.6, 13.8), (3.6, 7.0), (7.2, 7.0), (5.0, 1.2), (12.0, 8.6), (8.4, 8.6), (11.4, 13.8)]
slab("panel", [(-2.5, 14.6), (15.5, 16.4), (17.5, 9), (14, -0.4), (0.5, -0.4), (-4, 3.5)], 7.0, WHITE, 0.7)
for side in (-1, 1):
    slab(f"bolt-{side}", BOLT, 0.25, ORANGE, 0.0, side * 7.15)
# The motor, low behind it: a finned drum with an orange cap, and the sprocket's cover.
drum("motor", -3.5, -9.0, 6.6, -6.5, 6.5, ALLOY, 0.8)
for i in range(4):
    drum(f"motor-fin-{i}", -3.5, -9.0, 7.2, -4.4 + i * 2.6, -3.4 + i * 2.6, CASE, 0.2)
for side in (-1, 1):
    drum(f"motor-cap-{side}", -3.5, -9.0, 4.6, side * 6.4, side * 7.5, ORANGE if side > 0 else BLACK, 0.4)
    drum(f"motor-hub-{side}", -3.5, -9.0, 1.7, side * 7.4, side * 8.1, STEEL, 0.25, 20)
# The cradle: a tube down from the steering head each side, under the battery and up to the pivot.
for side in (-1, 1):
    y = MID + side * 4.6
    tube(f"cradle-{side}", [(25.5, MID + side * 2.6, 22), (22, y, 6), (17.5, y, -11), (13, y, -14.6), (0, y, -16.4), (-9, y, -14), (-13, y, -6)], 1.35, ORANGE)
    slab(f"pivot-{side}", [(-16, 6), (-9.5, 8), (-7, -3), (-9, -13.5), (-14, -13), (-17.5, -4)], 0.8, ORANGE, 0.4, side * 6.2)
    drum(f"pivot-bolt-{side}", -12.6, -4.0, 1.7, side * 6.8, side * 7.8, STEEL, 0.25, 20)
slab("skid-plate", [(19.5, -7), (20.6, -7.4), (17.5, -15.6), (13.5, -17.6), (-6, -18.4), (-6, -17.2), (13, -16.4), (16.4, -14.4)], 5.6, BLACK, 0.3)
slab("cross", [(-10, 14), (-5, 15), (-6, 11), (-10, 10)], 5, BLACK, 0.4)

# --- Thinned, and saved ------------------------------------------------------------------------

deps = bpy.context.evaluated_depsgraph_get()
total = 0
for o in list(bpy.data.objects):
    if o.type == "MESH" and len(o.data.polygons) > 1200:
        m = o.modifiers.new("thin", "DECIMATE")
        faces = len(o.data.polygons)
        tyre = o.data.materials[0] == RUBBER
        m.ratio = max(0.12, min(1.0, (3600 if tyre else 900 + faces * 0.09) / faces))
        n = o.modifiers.new("edges", "TRIANGULATE")
    if o.type == "MESH":
        for f in o.data.polygons:
            f.use_smooth = True
        o.data.set_sharp_from_angle(angle=math.radians(38))
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", export_apply=True, export_yup=True, use_selection=True)

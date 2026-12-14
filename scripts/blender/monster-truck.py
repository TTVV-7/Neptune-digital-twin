"""World Drive's monster truck (src/drive-app/rides/monster.js), modelled in Blender: the same truck
to the same sizes (5.4 m long, 3.5 m wide over the tyres, on y = 0, facing -z). Its shell is lofted
through sections from nose to tail as one smooth fibreglass body: bonnet, cab and bed, the cab's
glass cut into it under a painted roof and pillars, a bed sunk into the back, and arches cut high for
the tyres, trimmed in black. A blower through the bonnet, a roll bar, a light bar, tube bumpers and
the chassis under it all; huge lugged tyres on beadlock rims.

    python scripts/blender/monster-truck.py OUT_DIR
    node scripts/pack-ride-art.mjs OUT_DIR/monster-truck.glb

Nodes: body (all that rides on the springs: the Garage repaints its "paint", the glass is
see-through) and wheel_front (one wheel for all four, at its middle, the outside toward +x; the
left ones mirrored). The axles, shocks, driver and steering wheel are the game's own.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import (apply_mods, bake_ao, bent, box, cylinder, export, g, lathe, mat, node, reset, shoot, sphere,
                 studio)
import bpy
import bmesh
from mathutils import Matrix, Vector

OUT = sys.argv[-1]
reset()

AXLE = 1.6
TYRE = dict(radius=0.86, tread=0.8, width=0.8, x=1.36)
SEAT = (-0.42, 2.32, 0.05)

PAINT = mat("paint", 0x7ed321, 0.3, 0.2)
GLASS = mat("glass", 0x1a2633, 0.08, 0.4, alpha=0.55)
BLACK = mat("black", 0x0e0f11, 0.5, 0.2)
DARK = mat("dark", 0x26292e, 0.6, 0.3)
TRIMS = mat("seat", 0x15161a, 0.8)
CHROME = mat("chrome", 0x9aa1a8, 0.22, 0.9)
STEEL = mat("steel", 0x30343a, 0.5, 0.6)
HEAD = mat("headlight", 0xf2f8ff, 0.2, emit=0xdfefff, strength=0.9)
TAIL = mat("taillight", 0xff2a2a, 0.3, emit=0xff1a1a, strength=0.8)
AMBER = mat("amber", 0xffa31a, 0.3, emit=0xff9a10, strength=0.8)
RUBBER = mat("rubber", 0x18191b, 0.92)
RIM = mat("rim", 0xd5dbe1, 0.25, 0.75)

# --- the shell: sections across the truck, nose to tail ---
# ( z, bottom, shoulder, top, half width below the shoulder, half width above it, lower squareness,
# upper squareness ). Over the bonnet and bed the top is just above the shoulder (a flat deck with a
# rounded edge); over the cab it's the roof, the cab narrower than the body.
STATIONS = [
    (-2.66, 1.74, 2.24, 2.3, 0.9, 0.86, 3.0, 3.0),
    (-2.64, 1.65, 2.34, 2.42, 1.04, 1.0, 4.0, 3.0),
    (-2.58, 1.58, 2.43, 2.52, 1.12, 1.08, 5.0, 3.0),
    (-2.4, 1.55, 2.49, 2.58, 1.16, 1.12, 9.0, 3.0),
    (-1.9, 1.55, 2.52, 2.61, 1.18, 1.14, 9.0, 3.0),
    (-1.3, 1.55, 2.55, 2.64, 1.18, 1.14, 9.0, 3.0),
    (-1.14, 1.55, 2.57, 2.7, 1.18, 1.05, 9.0, 3.5),
    (-0.88, 1.55, 2.58, 2.96, 1.18, 1.0, 9.0, 4.0),
    (-0.6, 1.55, 2.6, 3.19, 1.18, 0.98, 9.0, 4.0),
    (-0.3, 1.55, 2.6, 3.25, 1.18, 0.97, 9.0, 4.5),
    (0.3, 1.55, 2.6, 3.25, 1.18, 0.97, 9.0, 4.5),
    (0.56, 1.55, 2.6, 3.19, 1.18, 0.98, 9.0, 4.0),
    (0.68, 1.55, 2.6, 2.95, 1.18, 1.0, 9.0, 4.0),
    (0.75, 1.55, 2.6, 2.69, 1.18, 1.08, 9.0, 3.0),
    (0.85, 1.55, 2.6, 2.67, 1.18, 1.13, 9.0, 3.0),
    (1.6, 1.55, 2.6, 2.67, 1.18, 1.13, 9.0, 3.0),
    (2.3, 1.55, 2.6, 2.67, 1.18, 1.13, 9.0, 3.0),
    (2.48, 1.56, 2.56, 2.63, 1.16, 1.11, 9.0, 3.0),
    (2.56, 1.6, 2.46, 2.53, 1.1, 1.05, 5.0, 3.0),
    (2.6, 1.68, 2.3, 2.36, 0.94, 0.9, 3.0, 3.0),
]
N_LOW, N_UP = 8, 11


def section(z, yb, ys, yt, w, wu, nl, nu):
    """Half a section, bottom middle to top middle: a squarish lower body to the shoulder, then the
    upper body (a deck's edge, or the cab) over it."""
    pts = []
    for i in range(N_LOW + 1):
        a = -math.pi / 2 + (math.pi / 2) * i / N_LOW
        c, s = math.cos(a), math.sin(a)
        pts.append((w * abs(c) ** (2 / nl), ys - (ys - yb) * abs(s) ** (2 / nl)))
    for i in range(1, N_UP + 1):
        a = (math.pi / 2) * i / N_UP
        c, s = math.cos(a), math.sin(a)
        pts.append((wu * abs(c) ** (2 / nu), ys + (yt - ys) * abs(s) ** (2 / nu)))
    pts[0] = (0, pts[0][1])
    pts[-1] = (0, pts[-1][1])
    return pts


def shell():
    bm = bmesh.new()
    rings = []
    for st in STATIONS:
        z = st[0]
        half = section(*st)
        ring = [(-x, y) for x, y in half] + [(x, y) for x, y in reversed(half[1:-1])]
        rings.append([bm.verts.new(g(x, y, z)) for x, y in ring])
    n = len(rings[0])
    for a, b in zip(rings, rings[1:]):
        for j in range(n):
            bm.faces.new((a[j], a[(j + 1) % n], b[(j + 1) % n], b[j]))
    for ring in (rings[0], rings[-1]):
        bm.faces.new(ring)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("shell")
    bm.to_mesh(me)
    o = bpy.data.objects.new("shell", me)
    bpy.context.scene.collection.objects.link(o)
    for m in (PAINT, GLASS, DARK, BLACK):
        me.materials.append(m)
    m = o.modifiers.new("sub", "SUBSURF")
    m.levels = 1
    apply_mods(o)
    return o


body = shell()

# The cab's glass, cut straight across the shell: above the belt, between the windscreen's foot and
# the rear window's, under the roof, and either side of each pillar (A up the windscreen's sides, B
# between the side windows, C up the rear window's). All between is glass but the roof and pillars.
V = lambda x, y, z: Vector((x, y, z))
BELT_Y, ROOF_Y, GLASS_Z = 2.67, 3.15, (-1.13, 0.745)
PILLAR = 0.05


def gv(v):
    return g(v.x, v.y, v.z)


def gn(n):
    return Vector((n.x, -n.z, n.y))


# A and C: where the windscreen (rear window) meets a side window, a strip down each: inside the
# planes either side of it, each parallel to one of the two windows.
SIDE_X = 0.92
SCREENS = {"A": (V(0, 2.68, -1.12), V(0, 0.74, -0.67).normalized()), "C": (V(0, 2.68, 0.75), V(0, 0.355, 0.935).normalized())}
B_Z = -0.08
cuts = [(V(0, BELT_Y, 0), V(0, 1, 0)), (V(0, ROOF_Y, 0), V(0, 1, 0)), (V(0, 0, GLASS_Z[0]), V(0, 0, 1)), (V(0, 0, GLASS_Z[1]), V(0, 0, 1)),
        (V(SIDE_X, 0, 0), V(1, 0, 0)), (V(-SIDE_X, 0, 0), V(1, 0, 0)), (V(0, 0, B_Z - PILLAR), V(0, 0, 1)), (V(0, 0, B_Z + PILLAR), V(0, 0, 1))]
for p0, n in SCREENS.values():
    cuts.append((p0 - n * 0.09, n))
bm = bmesh.new()
bm.from_mesh(body.data)
for p0, n in cuts:
    geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
    bmesh.ops.bisect_plane(bm, geom=geom, plane_co=gv(p0), plane_no=gn(n))
for f in bm.faces:
    c3 = f.calc_center_median()
    c = V(c3.x, c3.z, -c3.y)
    if not (GLASS_Z[0] < c.z < GLASS_Z[1] and BELT_Y < c.y < ROOF_Y):
        continue
    pillar = abs(c.x) > 0.8 and abs(c.z - B_Z) < PILLAR
    for p0, n in SCREENS.values():
        if abs(c.x) > SIDE_X and (c - p0).dot(n) > -0.09:
            pillar = True
    f.material_index = 0 if pillar else 1
bm.to_mesh(body.data)
bm.free()


def cut_with(cutter):
    b = body.modifiers.new("cut", "BOOLEAN")
    b.operation = "DIFFERENCE"
    b.object = cutter
    b.solver = "EXACT"
    b.material_mode = "TRANSFER"
    apply_mods(body)
    bpy.data.objects.remove(cutter)


# The bed sunk into the back, lined in black.
cut_with(box((1.96, 1.0, 1.52), (0, 2.75, 1.66), BLACK, bevel=0.04))
# The arches, cut high into the sides for the tyres to come up into, lined in dark.
for z in (-AXLE, AXLE):
    for side in (-1, 1):
        cut_with(cylinder(1.0, 0.7, (side * 1.24, TYRE["radius"], z), DARK, verts=56))
body.name = "shell"
parts = [body]
bpy.context.view_layer.update()


def hit(at, toward):
    d = g(*toward).normalized()
    ok, loc, nor, _ = body.ray_cast(g(*at), d)
    return (loc, nor) if ok else (None, None)


def stuck(size, at, toward, material, bevel=0.01, out=0.004):
    """A thin piece (size x across, y thick, z along) laid on the shell where a ray meets it."""
    loc, nor = hit(at, toward)
    if loc is None:
        print("MISSED", at)
        return None
    o = box(size, (0, 0, 0), material, bevel=bevel)
    o.rotation_mode = "QUATERNION"
    o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(nor)
    o.location = loc + nor * out
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=True, rotation=True)
    return o


def line(points, side, r, material):
    """A line drawn on the shell's side: each ( y, z ) carried in from outside onto it."""
    on = []
    for y, z in points:
        loc, nor = hit((side * 2, y, z), (-side, 0, 0))
        if loc is not None:
            p = loc + nor * 0.002
            on.append((p.x, p.z, -p.y))
    return bent(on, r, material, smooth=False) if len(on) > 1 else None


# The front: a black grille with chrome bars, square headlights in black surrounds.
parts.append(stuck((1.08, 0.02, 0.4), (0, 2.07, -3.5), (0, 0, 1), BLACK, out=0.002))
for i in range(4):
    parts.append(stuck((1.0, 0.03, 0.035), (0, 1.93 + i * 0.095, -3.5), (0, 0, 1), CHROME, bevel=0.012, out=0.014))
for side in (-1, 1):
    parts.append(stuck((0.34, 0.016, 0.26), (side * 0.8, 2.12, -3.5), (0, 0, 1), BLACK, out=0.002))
    parts.append(stuck((0.27, 0.03, 0.19), (side * 0.8, 2.12, -3.5), (0, 0, 1), HEAD, bevel=0.02))
    # Tall tail lights at the back's corners, and a stripe across the tailgate.
    parts.append(stuck((0.15, 0.03, 0.42), (side * 0.9, 2.15, 3.5), (0, 0, -1), TAIL, bevel=0.012))
parts.append(stuck((1.2, 0.012, 0.09), (0, 2.3, 3.5), (0, 0, -1), BLACK, out=0.002))
parts.append(stuck((0.9, 0.025, 0.05), (0, 2.46, 3.5), (0, 0, -1), TAIL, bevel=0.01))

# The blower through the bonnet: its case with ribs, the belt and pulleys at its front, the scoop
# on top with butterflies in its mouth.
parts.append(box((0.6, 0.26, 0.74), (0, 2.75, -1.55), CHROME, bevel=0.04))
for k in range(5):
    parts.append(box((0.64, 0.025, 0.04), (0, 2.76, -1.82 + k * 0.13), CHROME, bevel=0.01))
parts.append(cylinder(0.11, 0.06, (0.15, 2.74, -1.94), DARK, axis="Z", verts=20))
parts.append(cylinder(0.08, 0.06, (-0.12, 2.7, -1.94), DARK, axis="Z", verts=20))
parts.append(box((0.4, 0.035, 0.05), (0.02, 2.72, -1.96), BLACK, rot=(0, 0, 0.15)))
parts.append(box((0.7, 0.3, 0.46), (0, 3.0, -1.6), DARK, bevel=0.06))
parts.append(box((0.6, 0.22, 0.06), (0, 3.01, -1.84), BLACK, bevel=0.015))
for x in (-0.18, 0, 0.18):
    parts.append(box((0.14, 0.012, 0.04), (x, 3.01, -1.86), CHROME, rot=(0.6, 0, 0)))
# Bonnet pins and a power bulge under the blower.
parts.append(box((0.9, 0.06, 1.0), (0, 2.63, -1.55), PAINT, bevel=0.03))
for side in (-1, 1):
    parts.append(cylinder(0.025, 0.02, (side * 0.85, 2.63, -2.3), CHROME, axis="Y", verts=10))

# Down the sides: the arches trimmed in black, door lines, handles, black rockers with a chrome
# step, mirrors.
for z in (-AXLE, AXLE):
    for side in (-1, 1):
        arc = []
        for i in range(13):
            a = math.radians(45 + 90 * i / 12)
            arc.append((side * 1.185, TYRE["radius"] + 1.02 * math.sin(a), z + 1.02 * math.cos(a)))
        parts.append(bent(arc, 0.055, BLACK))
for side in (-1, 1):
    parts.append(line([(1.85, -1.06), (2.56, -1.1)], side, 0.006, BLACK))
    parts.append(line([(1.62, 0.66), (2.56, 0.7)], side, 0.006, BLACK))
    parts.append(stuck((0.04, 0.03, 0.18), (side * 2, 2.42, 0.45), (-side, 0, 0), CHROME, bevel=0.012))
    parts.append(box((0.07, 0.24, 1.1), (side * 1.2, 1.68, -0.02), BLACK, bevel=0.025))
    parts.append(bent([(side * 1.3, 1.5, -0.55), (side * 1.3, 1.5, 0.5)], 0.045, CHROME, smooth=False))
    for z in (-0.5, 0.45):
        parts.append(bent([(side * 1.2, 1.56, z), (side * 1.3, 1.5, z)], 0.03, CHROME, smooth=False))
    parts.append(box((0.08, 0.24, 0.18), (side * 1.32, 2.86, -0.95), BLACK, bevel=0.03))
    parts.append(bent([(side * 1.0, 2.72, -0.98), (side * 1.29, 2.82, -0.95)], 0.02, BLACK, smooth=False))

# Tube bumpers, front and back, on brackets from the frame rails.
for end, z in ((-1, -2.76), (1, 2.68)):
    parts.append(bent([(-1.12, 1.62, z - end * 0.08), (-1.0, 1.62, z), (1.0, 1.62, z), (1.12, 1.62, z - end * 0.08)], 0.07, CHROME))
    for side in (-1, 1):
        parts.append(bent([(side * 0.55, 1.35, end * 2.45), (side * 0.6, 1.62, z)], 0.045, STEEL, smooth=False))

# The cab's roof: a light bar on mounts, ambers at its ends.
parts.append(box((1.5, 0.1, 0.16), (0, 3.33, -0.2), BLACK, bevel=0.03))
for side in (-1, 1):
    parts.append(box((0.06, 0.1, 0.1), (side * 0.6, 3.27, -0.2), BLACK))
for i in range(6):
    parts.append(box((0.2, 0.07, 0.02), (-0.6 + i * 0.24, 3.33, -0.285), AMBER if i in (0, 5) else HEAD, bevel=0.01))

# A roll bar over the bed, just behind the cab, braced back to the bed's corners.
parts.append(bent([(-0.9, 2.3, 0.98), (-0.9, 3.25, 0.98), (-0.75, 3.46, 0.98), (0.75, 3.46, 0.98), (0.9, 3.25, 0.98), (0.9, 2.3, 0.98)], 0.06, CHROME, resolution=2))
for side in (-1, 1):
    parts.append(bent([(side * 0.78, 3.4, 0.98), (side * 0.86, 2.3, 2.2)], 0.05, CHROME, smooth=False))
    parts.append(cylinder(0.09, 0.03, (side * 0.9, 2.26, 0.98), CHROME, axis="Y", verts=16))
# Spare tyre lying in the bed.
parts.append(lathe([(0.24, -0.1), (0.36, -0.12), (0.4, 0), (0.36, 0.12), (0.24, 0.1)], RUBBER, 24, axis="Y"))
parts[-1].location = g(0, 2.37, 1.75)
bpy.ops.object.select_all(action="DESELECT")
parts[-1].select_set(True)
bpy.context.view_layer.objects.active = parts[-1]
bpy.ops.object.transform_apply(location=True)

# Inside the cab: a floor, two seats and the dash.
parts.append(box((1.9, 0.04, 1.75), (0, 2.18, -0.2), TRIMS))
for x in (SEAT[0], -SEAT[0]):
    parts.append(box((0.5, 0.12, 0.5), (x, 2.27, SEAT[2] - 0.05), TRIMS, bevel=0.04))
    parts.append(box((0.5, 0.75, 0.12), (x, 2.66, SEAT[2] + 0.28), TRIMS, bevel=0.05, rot=(-0.12, 0, 0)))
parts.append(box((1.9, 0.18, 0.4), (0, 2.6, -0.9), TRIMS, bevel=0.04))

# Under the shell: two frame rails with cross tubes and kick-ups to the bumpers, the engine's sump,
# and the shocks' tops where they're bolted into the body (their shafts are the game's, on the axles).
for side in (-1, 1):
    parts.append(bent([(side * 0.55, 1.35, -2.5), (side * 0.55, 1.35, 2.45)], 0.07, STEEL, smooth=False))
    parts.append(bent([(side * 0.55, 1.35, -2.2), (side * 0.9, 1.6, -2.45)], 0.05, STEEL, smooth=False))
    parts.append(bent([(side * 0.55, 1.35, 2.2), (side * 0.9, 1.6, 2.4)], 0.05, STEEL, smooth=False))
for z in (-2.3, -0.9, 0, 0.9, 2.3):
    parts.append(bent([(-0.55, 1.35, z), (0.55, 1.35, z)], 0.05, STEEL, smooth=False))
parts.append(box((0.7, 0.4, 1.0), (0, 1.42, -1.1), DARK, bevel=0.05))
for z in (-AXLE, AXLE):
    for side in (-1, 1):
        for along in (-0.28, 0.28):
            parts.append(cylinder(0.05, 0.5, (side * 0.78, 1.55, z + along), CHROME, axis="Y", verts=12))
            parts.append(cylinder(0.075, 0.06, (side * 0.78, 1.8, z + along), STEEL, axis="Y", verts=12))


# --- the wheel: a fat lugged tyre on a beadlock rim ---
def wheel(name):
    radius, tread, width = TYRE["radius"], TYRE["tread"], TYRE["width"]
    half = width / 2
    bead = radius * 0.5
    prof = [(bead, -half * 0.9), (tread * 0.78, -half), (tread * 0.93, -half * 0.96), (tread, -half * 0.78),
            (tread, half * 0.78), (tread * 0.93, half * 0.96), (tread * 0.78, half), (bead, half * 0.9)]
    out = [lathe(prof, RUBBER, 48, name + "_tyre")]
    # Lugs: two rows staggered round the tread, each leaning one way so they make chevrons, and
    # wrapping over the shoulder onto the sidewall.
    LUGS = 18
    for i in range(LUGS):
        for row in (-1, 1):
            a = (i + (0.5 if row > 0 else 0)) / LUGS * math.pi * 2
            lug = box((width * 0.44, radius - tread + 0.02, 0.17), (0, 0, 0), RUBBER, bevel=0.018, segs=1)
            shoulder = box((0.08, 0.16, 0.17), (0, 0, 0), RUBBER, bevel=0.018, segs=1)
            shoulder.data.transform(Matrix.Translation(g(row * (half * 0.86), -0.07, 0)))
            lug.data.transform(Matrix.Translation(g(row * width * 0.24, 0, 0)))
            for o in (lug, shoulder):
                o.data.transform(Matrix.Rotation(a, 4, "X") @ Matrix.Translation(g(0, (tread + radius) / 2 - 0.01, 0)) @ Matrix.Rotation(row * 0.32, 4, "Z"))
                out.append(o)
    # The rim: a barrel, dished deep from the outer face, a beadlock ring bolted round it, eight
    # spokes and a hub with its nuts.
    face = half * 0.5
    out.append(lathe([(bead * 0.97, -half * 0.88), (bead, -half * 0.8), (bead, half * 0.8), (bead * 0.97, half * 0.88)], RIM, 40))
    out.append(lathe([(bead * 1.04, half * 0.8), (bead * 1.08, half * 0.84), (bead * 1.08, half * 0.95), (bead * 0.9, half * 0.97), (bead * 0.86, half * 0.88)], RIM, 40))
    for i in range(16):
        a = i / 16 * math.pi * 2
        out.append(cylinder(0.018, 0.03, (half * 0.97, math.cos(a) * bead * 0.98, math.sin(a) * bead * 0.98), CHROME, verts=6))
    out.append(lathe([(bead * 0.96, face - 0.08), (bead * 0.55, face - 0.02), (bead * 0.3, face)], DARK, 32))
    for i in range(8):
        a = i / 8 * math.pi * 2
        s = box((0.06, bead * 0.78, 0.08), (0, 0, 0), RIM, bevel=0.02)
        s.data.transform(Matrix.Rotation(a, 4, "X") @ Matrix.Translation(g(face + 0.02, bead * 0.5, 0)))
        out.append(s)
    out.append(lathe([(0.0, face + 0.11), (0.08, face + 0.1), (0.14, face + 0.05), (0.15, face)], CHROME, 24))
    for i in range(8):
        a = i / 8 * math.pi * 2
        out.append(cylinder(0.02, 0.04, (face + 0.06, math.cos(a) * 0.17, math.sin(a) * 0.17), DARK, verts=6))
    return node(name, out, angle=50)


wheel_node = wheel("wheel_front")
body_node = node("body", parts, angle=35)
nodes = [body_node, wheel_node]
bake_ao(nodes)
export(os.path.join(OUT, "monster-truck.glb"), nodes)

# Previews: wheels at their axles.
for side in (-1, 1):
    for z in (-AXLE, AXLE):
        c = wheel_node.copy()
        c.data = wheel_node.data
        bpy.context.scene.collection.objects.link(c)
        c.location = g(side * TYRE["x"], TYRE["radius"], z)
        c.scale = (side, 1, 1)
wheel_node.hide_render = True
cam = studio()
shoot(cam, os.path.join(OUT, "monster-q.png"), (-7.5, 4.2, -8.5), (0, 1.5, 0), 40)
shoot(cam, os.path.join(OUT, "monster-side.png"), (12, 1.8, 0), (0, 1.6, 0), 40)
shoot(cam, os.path.join(OUT, "monster-rear.png"), (6, 4.5, 8.0), (0, 1.6, 0), 40)

"""World Drive's city bus (src/drive-app/rides/bus.js), modelled in Blender: the same low-floor bus
to the same sizes (12 m long, 2.55 m wide, on y = 0, facing -z). Its body is lofted through
sections from front to back as one shell with rounded corners and roof edges, its glass, pillars,
doors, rubbing strip and white roof cut into it; arches cut for the wheels; lights, bumpers,
mirrors on arms, roof pods, seats and passengers.

    python scripts/blender/city-bus.py OUT_DIR
    node scripts/pack-ride-art.mjs OUT_DIR/city-bus.glb

Nodes: body (all that's fixed: the Garage repaints its "paint", its decals go on the roof too, the
glass is see-through), wheel_front and wheel_rear (at the wheel's middle, the outside toward +x;
the left ones mirrored). The driver, steering wheel and route sign are the game's own.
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

FRONT_AXLE, REAR_AXLE = -3.3, 2.7
HALF = 1.275
FRONT_TYRE = dict(radius=0.5, width=0.3, x=1.05)
REAR_TYRE = dict(radius=0.5, width=0.26)
REAR_X = (0.86, 1.13)
SILL, EAVES, ROOF = 1.25, 2.68, 2.92
FRONT, BACK = -6.0, 5.95
SEAT = (-0.72, 1.45, -5.0)

PAINT = mat("paint", 0x2440c9, 0.35, 0.15)
ROOFW = mat("decal-roof", 0xf2f4f6, 0.45)
POD = mat("pod", 0xd9dde2, 0.5)
GLASS = mat("glass", 0x1a2633, 0.08, 0.4, alpha=0.55)
DOOR = mat("door", 0x14202c, 0.1, 0.5)
BLACK = mat("black", 0x0e0f11, 0.5, 0.2)
DARK = mat("dark", 0x26292e, 0.6, 0.3)
SEATS = mat("seat", 0x283a63, 0.8)
TRIMS = mat("trim", 0x3a3f46, 0.7)
CHROME = mat("chrome", 0x9aa1a8, 0.25, 0.9)
HEAD = mat("headlight", 0xf2f8ff, 0.2, emit=0xdfefff, strength=0.9)
TAIL = mat("taillight", 0xff2a2a, 0.3, emit=0xff1a1a, strength=0.8)
AMBER = mat("amber", 0xffa31a, 0.3, emit=0xff9a10, strength=0.8)
RUBBER = mat("rubber", 0x18191b, 0.9)
RIM = mat("rim", 0xd5dbe1, 0.3, 0.7)

# --- the shell: sections down the bus ---
# ( z, half width, bottom, top ): the ends drawn in by their rounded corners.
STATIONS = [
    (FRONT, 1.1, 0.42, 2.84),
    (FRONT + 0.025, 1.2, 0.38, 2.89),
    (FRONT + 0.08, 1.255, 0.36, 2.91),
    (FRONT + 0.2, HALF, 0.36, ROOF),
    (0.0, HALF, 0.36, ROOF),
    (BACK - 0.2, HALF, 0.36, ROOF),
    (BACK - 0.08, 1.255, 0.36, 2.91),
    (BACK - 0.025, 1.2, 0.38, 2.89),
    (BACK, 1.1, 0.42, 2.84),
]
N = 14  # points on each quarter of a section


def section(w, yb, yt):
    """Half a section, bottom middle to top middle: square-cornered below, the roof's edge rounded
    and the sides leaning in a touch above the windows."""
    pts = []
    mid = 1.6
    for i in range(N + 1):
        a = -math.pi / 2 + (math.pi / 2) * i / N
        c, s = math.cos(a), math.sin(a)
        pts.append((w * abs(c) ** (2 / 12), mid - (mid - yb) * abs(s) ** (2 / 12)))
    for i in range(1, N + 1):
        a = (math.pi / 2) * i / N
        c, s = math.cos(a), math.sin(a)
        y = mid + (yt - mid) * abs(s) ** (2 / 7)
        pts.append((w * abs(c) ** (2 / 7) * (1 - 0.025 * max(0, y - EAVES + 0.4)), y))
    pts[0] = (0, pts[0][1])
    pts[-1] = (0, pts[-1][1])
    return pts


def shell():
    bm = bmesh.new()
    rings = []
    zs = []
    for a, b in zip(STATIONS, STATIONS[1:]):
        steps = max(1, round((b[0] - a[0]) / 0.3)) if b[1] == a[1] == HALF else 1
        for k in range(steps):
            t = k / steps
            zs.append(tuple(a[j] + (b[j] - a[j]) * t for j in range(4)))
    zs.append(STATIONS[-1])
    for z, w, yb, yt in zs:
        half = section(w, yb, yt)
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
    for m in (PAINT, GLASS, BLACK, ROOFW, DOOR, DARK):
        me.materials.append(m)
    return o


body = shell()
P_PAINT, P_GLASS, P_BLACK, P_ROOF, P_DOOR = range(5)

# Where things are cut across the shell: the glass band between the sill and the eaves, a black
# band at its top, the pillars every 1.21 m, the two doors on the kerb (right) side, the windscreen
# under the route sign, the rear window, a black rubbing strip along the bottom, and the white roof.
PILLARS = [-5.85 + k * 1.21 for k in range(10)]
DOORS = [(-5.55, -4.35), (0.15, 1.35)]
SIDE_END = 4.98
BAND = EAVES - 0.12
STRIP = 0.5
V = lambda x, y, z: Vector((x, y, z))


def gv(v):
    return g(v.x, v.y, v.z)


def gn(n):
    return Vector((n.x, -n.z, n.y))


cuts = [(V(0, y, 0), V(0, 1, 0)) for y in (STRIP, SILL, BAND, EAVES, 0.45, 1.62, 2.42, 2.38)]
cuts += [(V(0, 0, z), V(0, 0, 1)) for z in (SIDE_END, -5.82)]
for z in PILLARS:
    cuts += [(V(0, 0, z - 0.07), V(0, 0, 1)), (V(0, 0, z + 0.07), V(0, 0, 1))]
for z0, z1 in DOORS:
    for z in (z0, z1, (z0 + z1) / 2):
        cuts += [(V(0, 0, z - 0.035), V(0, 0, 1)), (V(0, 0, z + 0.035), V(0, 0, 1))]
cuts += [(V(x, 0, 0), V(1, 0, 0)) for x in (-1.12, 1.12, -1.18, 1.18, -0.85, 0.85)]
bm = bmesh.new()
bm.from_mesh(body.data)
for p0, n in cuts:
    geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
    bmesh.ops.bisect_plane(bm, geom=geom, plane_co=gv(p0), plane_no=gn(n))


def kind(c, normal):
    x, y, z = c
    side = abs(normal.x) > 0.7
    front = normal.z < -0.7
    back = normal.z > 0.7
    if y > EAVES + 0.01:
        return P_ROOF
    if y < STRIP:
        return P_BLACK
    if side:
        door = None
        if x > 0:
            for z0, z1 in DOORS:
                if z0 - 0.035 < z < z1 + 0.035:
                    door = (z0, z1)
        if door:
            z0, z1 = door
            if y < 0.45:
                return P_BLACK
            if min(abs(z - z0), abs(z - z1), abs(z - (z0 + z1) / 2)) < 0.035 or BAND < y or abs(y - SILL) < 0.02:
                return P_BLACK
            return P_DOOR
        if SILL < y < EAVES and -5.82 < z < SIDE_END:
            if y > BAND or any(abs(z - p) < 0.07 for p in PILLARS):
                return P_BLACK
            return P_GLASS
        return P_PAINT
    if front:
        if SILL < y < EAVES and abs(x) < 1.12:
            return P_GLASS if y < 2.38 else P_BLACK
        if SILL < y < EAVES:
            return P_BLACK
        return P_PAINT
    if back:
        if 1.62 < y < 2.42 and abs(x) < 0.85:
            return P_BLACK
        return P_PAINT
    # The rounded corners between: black where they meet the glass, else paint.
    if SILL < y < EAVES and (z < -5.82):
        return P_BLACK
    return P_PAINT


for f in bm.faces:
    c3 = f.calc_center_median()
    n3 = f.normal
    f.material_index = kind((c3.x, c3.z, -c3.y), V(n3.x, n3.z, -n3.y))
# The flat sides, many strips from the cuts, merged back into big faces (each material its own).
bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(0.5), verts=bm.verts[:], edges=bm.edges[:], delimit={"MATERIAL"})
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


for z in (FRONT_AXLE, REAR_AXLE):
    for side in (-1, 1):
        cut_with(cylinder(0.63, 0.8, (side * 1.12, 0.5, z), DARK, verts=48))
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


# The front: headlights in black surrounds with indicators over them, a bumper, wipers.
for side in (-1, 1):
    parts.append(stuck((0.52, 0.014, 0.26), (side * 0.86, 0.95, -7), (0, 0, 1), BLACK, out=0.002))
    parts.append(stuck((0.42, 0.03, 0.15), (side * 0.86, 0.91, -7), (0, 0, 1), HEAD, bevel=0.02))
    parts.append(stuck((0.14, 0.03, 0.06), (side * 0.86, 1.04, -7), (0, 0, 1), AMBER, bevel=0.01))
    parts.append(box((0.04, 0.03, 0.6), (side * 0.5, 1.4, FRONT - 0.04), BLACK, rot=(0, 0, side * 1.2)))
    # Indicators on the corners and down the side, the tail lights.
    parts.append(stuck((0.06, 0.02, 0.18), (side * 2, 0.9, -4.2), (-side, 0, 0), AMBER, bevel=0.008))
    parts.append(stuck((0.24, 0.03, 0.52), (side * 1.06, 1.0, 7), (0, 0, -1), TAIL, bevel=0.02))
    parts.append(stuck((0.24, 0.03, 0.14), (side * 1.06, 1.34, 7), (0, 0, -1), AMBER, bevel=0.01))
    # A mirror arm curving out and down from the top corner, the mirror on its end.
    parts.append(bent([(side * 1.18, 2.6, FRONT + 0.1), (side * 1.42, 2.6, FRONT - 0.2), (side * 1.47, 2.45, FRONT - 0.3), (side * 1.47, 2.22, FRONT - 0.3)], 0.025, BLACK))
    parts.append(box((0.08, 0.38, 0.22), (side * 1.47, 2.02, FRONT - 0.3), BLACK, bevel=0.03))
    # The engine's louvres on the left at the back.
    if side < 0:
        for k in range(6):
            parts.append(stuck((0.03, 0.03, 0.75), (-2, 1.8 + k * 0.1, 5.4), (1, 0, 0), BLACK, bevel=0.008))
parts.append(box((2.45, 0.3, 0.14), (0, 0.5, FRONT - 0.04), BLACK, bevel=0.05))
parts.append(box((2.45, 0.3, 0.14), (0, 0.5, BACK + 0.04), BLACK, bevel=0.05))
# Under the route sign, a frame round it (the sign's the game's own).
parts.append(stuck((2.32, 0.03, 0.3), (0, 2.56, -7), (0, 0, 1), BLACK, out=0.003))
# The roof: its pods, rounded, with grilles on top.
for at, size in (((0, 3.0, 0.9), (1.7, 0.26, 2.6)), ((0, 2.99, 4.3), (1.4, 0.22, 1.2))):
    parts.append(box(size, at, POD, bevel=0.09, segs=3))
    for k in range(3):
        parts.append(box((size[0] * 0.7, 0.02, 0.12), (0, at[1] + size[1] / 2, at[2] - size[2] * 0.3 + k * size[2] * 0.3), DARK, bevel=0.01))

# Inside: the floor, rows of seats down both sides (none in the middle doorway), the driver's seat,
# the dash, and passengers.
parts.append(box((2.3, 0.04, 11.6), (0, 1.2, -0.2), TRIMS))
for side in (-1, 1):
    z = -3.6
    while z <= 4.65:
        if not (side > 0 and -0.1 < z < 1.6):
            parts.append(box((0.88, 0.1, 0.45), (side * 0.72, SILL + 0.15, z), SEATS, bevel=0.035))
            parts.append(box((0.88, 0.62, 0.08), (side * 0.72, SILL + 0.47, z + 0.24), SEATS, bevel=0.035, rot=(-0.1, 0, 0)))
            parts.append(box((0.88, 0.05, 0.05), (side * 0.72, SILL + 0.8, z + 0.26), CHROME, bevel=0.02))
        z += 0.82
    # Grab poles by the doors.
for z in (-4.3, -0.05, 1.45):
    parts.append(cylinder(0.02, 1.5, (0.95, 1.95, z), CHROME, axis="Y", verts=8))
parts.append(box((0.5, 0.12, 0.5), (SEAT[0], 1.36, SEAT[2]), BLACK, bevel=0.04))
parts.append(box((0.5, 0.7, 0.1), (SEAT[0], 1.72, SEAT[2] + 0.28), BLACK, bevel=0.04, rot=(-0.12, 0, 0)))
parts.append(box((2.3, 0.3, 0.45), (0, SILL + 0.1, -5.65), DARK, bevel=0.05))
# Passengers: a body, shoulders, arms resting, a head and hair, each in their own colours.
PEOPLE = [(-1, -2.78, 0xd94a3a, 0x3b2a20, 0xe0ac86), (1, -1.96, 0x3ab06c, 0xe5c07a, 0x8d5a3b), (-1, 0.5, 0xf2b632, 0x1d1d1d, 0xc68e6a),
          (1, 2.42, 0x7a5cd6, 0x8a5a33, 0xf1c9a5), (-1, 3.24, 0x2f8fd8, 0xc9c9c9, 0x5e3b25)]
for i, (side, z, shirt, hair, skin) in enumerate(PEOPLE):
    x = side * 0.62
    cloth = mat("shirt%d" % i, shirt, 0.8)
    s = mat("skin%d" % i, skin, 0.7)
    h = mat("hair%d" % i, hair, 0.9)
    parts.append(sphere(0.2, (x, SILL + 0.52, z + 0.06), cloth, scale=(1, 1.45, 0.75), segs=12, rings=8))
    parts.append(sphere(0.12, (x, SILL + 0.32, z - 0.12), cloth, scale=(1.5, 0.8, 1.6), segs=10, rings=6))
    for arm in (-1, 1):
        parts.append(bent([(x + arm * 0.19, SILL + 0.7, z + 0.06), (x + arm * 0.2, SILL + 0.45, z - 0.02), (x + arm * 0.1, SILL + 0.38, z - 0.2)], 0.05, cloth))
    parts.append(cylinder(0.05, 0.1, (x, SILL + 0.83, z + 0.04), s, axis="Y", verts=8))
    parts.append(sphere(0.115, (x, SILL + 0.96, z + 0.02), s, scale=(0.9, 1.05, 1), segs=12, rings=8))
    parts.append(sphere(0.122, (x, SILL + 0.99, z + 0.04), h, scale=(0.95, 0.85, 1.02), segs=12, rings=6))


# --- wheels: a tall tyre on a steel rim with its hub and nuts; the rear ones dished deep ---
def wheel(name, radius, width, dish):
    half = width / 2
    inner = radius * 0.6
    sh = 0.05
    prof = [(inner, -half), (radius - sh, -half), (radius - sh * 0.3, -half + sh * 0.3), (radius, -half + sh),
            (radius, half - sh), (radius - sh * 0.3, half - sh * 0.3), (radius - sh, half), (inner, half)]
    out = [lathe(prof, RUBBER, 36, name + "_tyre")]
    for k in (-1, 1):
        out.append(lathe([(radius + 0.002, k * 0.03 - 0.008), (radius + 0.002, k * 0.03 + 0.008)], BLACK, 36))
    face = half * 0.8 - dish
    out.append(lathe([(inner * 0.98, -half * 0.9), (inner, half * 0.85), (inner * 1.05, half * 0.92), (inner * 0.97, half * 0.95)], RIM, 32))
    out.append(lathe([(inner * 0.98, half * 0.6), (inner * 0.75, face + 0.01), (inner * 0.5, face), (inner * 0.42, face + 0.02)], RIM, 32))
    for i in range(10):
        a = i / 10 * math.pi * 2
        out.append(cylinder(0.035, 0.03, (face + 0.004, math.cos(a) * inner * 0.62, math.sin(a) * inner * 0.62), DARK, verts=10))
    out.append(lathe([(0.0, face + 0.1), (0.07, face + 0.09), (0.11, face + 0.05), (inner * 0.42, face + 0.02)], CHROME, 24))
    for i in range(10):
        a = i / 10 * math.pi * 2
        out.append(cylinder(0.014, 0.04, (face + 0.04, math.cos(a) * 0.15, math.sin(a) * 0.15), CHROME, verts=6))
    return node(name, out, angle=50)


wf = wheel("wheel_front", FRONT_TYRE["radius"], FRONT_TYRE["width"], 0.02)
wr = wheel("wheel_rear", REAR_TYRE["radius"], REAR_TYRE["width"], 0.1)
body_node = node("body", parts, angle=35)
nodes = [body_node, wf, wr]
bake_ao(nodes)
export(os.path.join(OUT, "city-bus.glb"), nodes)

for side in (-1, 1):
    for at, w in [((side * FRONT_TYRE["x"], 0.5, FRONT_AXLE), wf)] + [((side * x, 0.5, REAR_AXLE), wr) for x in REAR_X]:
        c = w.copy()
        c.data = w.data
        bpy.context.scene.collection.objects.link(c)
        c.location = g(*at)
        c.scale = (side, 1, 1)
wf.hide_render = wr.hide_render = True
cam = studio()
shoot(cam, os.path.join(OUT, "bus-q.png"), (9, 4.5, -12), (0, 1.4, -1), 35)
shoot(cam, os.path.join(OUT, "bus-side.png"), (18, 1.6, 0), (0, 1.5, 0), 35)
shoot(cam, os.path.join(OUT, "bus-rear.png"), (-8, 5, 13), (0, 1.4, 1), 35)

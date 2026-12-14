"""World Drive's rocket dragster (src/drive-app/rides/dragster.js), modelled in Blender: the same car to
the same sizes (6.8 m long, 2.2 m wide over the slicks, on y = 0, facing -z). Its needle of a body
lofted through sections from nose to tail, the cockpit sunk into it; side pods, a front wing on end
plates, a roll cage and bubble canopy, the rocket turned as one piece with its rings and nozzle on
a cradle, the big wing on its struts, the parachute pack and wheelie bar; wire-spoked front wheels
and huge slicks on deep rims.

    python scripts/blender/rocket-dragster.py OUT_DIR
    node scripts/pack-ride-art.mjs OUT_DIR/rocket-dragster.glb

Nodes: body (all that's fixed: the Garage repaints its "paint", the canopy is see-through),
wheel_front and wheel_rear (at the axle, the outside toward +x; the left ones mirrored). The
driver, the flame and the nozzle's hot lip are the game's own.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import apply_mods, bake_ao, bent, box, cylinder, export, g, lathe, mat, node, reset, shoot, sphere, studio
import bpy
import bmesh
from mathutils import Matrix, Vector

OUT = sys.argv[-1]
reset()

FRONT_AXLE, REAR_AXLE = -2.75, 1.75
FRONT_TYRE = dict(radius=0.27, width=0.1, x=0.5)
REAR_TYRE = dict(radius=0.62, width=0.55, x=0.82)
SEAT = (0, 0.42, 0.55)
NOZZLE = dict(y=0.92, z=2.55, radius=0.2)

PAINT = mat("paint", 0xd81e2c, 0.25, 0.3)
GLASS = mat("glass", 0x1a2633, 0.08, 0.4, alpha=0.55)
CARBON = mat("carbon", 0x1c1e22, 0.35, 0.5)
BLACK = mat("black", 0x0e0f11, 0.5, 0.2)
DARK = mat("dark", 0x26292e, 0.6, 0.3)
CHROME = mat("chrome", 0x9aa1a8, 0.22, 0.9)
TANK = mat("tank", 0xe8edf2, 0.2, 0.85)
CHUTE = mat("chute", 0x15171b, 0.8)
YELLOW = mat("yellow", 0xffc21a, 0.6)
RUBBER = mat("rubber", 0x141516, 0.85)
RIM = mat("rim", 0xd5dbe1, 0.25, 0.75)

# --- the body: sections from nose to tail ---
# ( z, half width, bottom, top )
STATIONS = [
    (-3.43, 0.04, 0.25, 0.28),
    (-3.36, 0.09, 0.21, 0.31),
    (-3.0, 0.12, 0.19, 0.34),
    (-2.2, 0.16, 0.18, 0.41),
    (-1.4, 0.21, 0.18, 0.47),
    (-0.6, 0.27, 0.18, 0.52),
    (0.0, 0.31, 0.18, 0.57),
    (0.6, 0.33, 0.19, 0.58),
    (1.1, 0.33, 0.2, 0.62),
    (1.9, 0.32, 0.2, 0.69),
    (2.42, 0.3, 0.22, 0.68),
    (2.53, 0.26, 0.26, 0.6),
    (2.57, 0.18, 0.33, 0.5),
]
N = 10


def section(w, yb, yt):
    """Half a section, bottom middle to top middle: flat-bottomed, its top rounded over."""
    mid = yb + (yt - yb) * 0.4
    pts = []
    for i in range(N + 1):
        a = -math.pi / 2 + (math.pi / 2) * i / N
        c, s = math.cos(a), math.sin(a)
        pts.append((w * abs(c) ** (2 / 5), mid - (mid - yb) * abs(s) ** (2 / 5)))
    for i in range(1, N + 1):
        a = (math.pi / 2) * i / N
        c, s = math.cos(a), math.sin(a)
        pts.append((w * abs(c) ** (2 / 2.6), mid + (yt - mid) * abs(s) ** (2 / 2.6)))
    pts[0] = (0, pts[0][1])
    pts[-1] = (0, pts[-1][1])
    return pts


def catmull(p0, p1, p2, p3, t):
    t2, t3 = t * t, t * t * t
    return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3)


def stations(per=3):
    out = []
    S = STATIONS
    for i in range(len(S) - 1):
        for k in range(per):
            t = k / per
            a, b, c, d = S[max(i - 1, 0)], S[i], S[i + 1], S[min(i + 2, len(S) - 1)]
            out.append(tuple(catmull(a[j], b[j], c[j], d[j], t) for j in range(4)))
    out.append(S[-1])
    return out


def loft():
    bm = bmesh.new()
    rings = []
    for z, w, yb, yt in stations():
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
    me = bpy.data.meshes.new("body")
    bm.to_mesh(me)
    o = bpy.data.objects.new("hull", me)
    bpy.context.scene.collection.objects.link(o)
    me.materials.append(PAINT)
    return o


hull = loft()
# The cockpit, sunk into it and lined in black.
b = hull.modifiers.new("cut", "BOOLEAN")
cutter = box((0.5, 0.6, 0.95), (0, 0.75, 0.5), BLACK, bevel=0.08, segs=3)
b.operation, b.object, b.solver, b.material_mode = "DIFFERENCE", cutter, "EXACT", "TRANSFER"
apply_mods(hull)
bpy.data.objects.remove(cutter)
parts = [hull]

# Side pods either side of the cockpit, a scoop in each front.
for side in (-1, 1):
    pod = box((0.16, 0.2, 1.4), (side * 0.38, 0.32, 0.9), PAINT, bevel=0.07, segs=3)
    for v in pod.data.vertices:
        t = min(1, max(0, (-v.co.y - 0.2) / 0.5))  # the front half-metre drawn down and in
        v.co.z = 0.32 + (v.co.z - 0.32) * (0.6 + 0.4 * t)
    parts.append(pod)
    parts.append(box((0.1, 0.1, 0.04), (side * 0.38, 0.33, 0.2), BLACK, bevel=0.02))
# The front wing: an aerofoil across the nose, its end plates, and a stripe down the nose.
fw = box((1.2, 0.035, 0.24), (0, 0.2, -3.22), CARBON, bevel=0.015, segs=2)
for v in fw.data.vertices:
    v.co.z += 0.02 * (1 if -v.co.y < -3.25 else 0)
parts.append(fw)
for side in (-1, 1):
    parts.append(box((0.02, 0.14, 0.34), (side * 0.6, 0.24, -3.24), PAINT, bevel=0.008))
    parts.append(bent([(side * 0.12, 0.3, FRONT_AXLE), (side * 0.42, FRONT_TYRE["radius"], FRONT_AXLE)], 0.02, CHROME, smooth=False))
    parts.append(bent([(side * 0.1, 0.24, FRONT_AXLE - 0.15), (side * 0.42, FRONT_TYRE["radius"], FRONT_AXLE)], 0.014, CHROME, smooth=False))

# The roll cage, the seat's back, the steering wheel, and the canopy over the cockpit on its frame.
sz = SEAT[2]
for side in (-1, 1):
    parts.append(bent([(side * 0.28, 0.55, sz + 0.35), (side * 0.24, 0.95, sz + 0.32), (side * 0.2, 1.12, sz + 0.25)], 0.025, CHROME))
    parts.append(bent([(side * 0.28, 0.55, sz - 0.55), (side * 0.2, 1.05, sz - 0.2)], 0.022, CHROME, smooth=False))
parts.append(bent([(-0.2, 1.12, sz + 0.25), (0, 1.15, sz + 0.25), (0.2, 1.12, sz + 0.25)], 0.025, CHROME))
parts.append(bent([(0, 1.14, sz + 0.25), (0, 0.65, sz + 0.75)], 0.022, CHROME, smooth=False))
seat = box((0.42, 0.6, 0.08), (0, 0.75, sz + 0.3), BLACK, bevel=0.035, segs=3, rot=(-0.3, 0, 0))
parts.append(seat)
parts.append(cylinder(0.025, 0.25, (0, 0.72, sz - 0.42), DARK, axis="Z", verts=10))
parts.append(box((0.26, 0.04, 0.03), (0, 0.78, sz - 0.55), BLACK, bevel=0.012))
for side in (-1, 1):
    parts.append(box((0.04, 0.12, 0.035), (side * 0.12, 0.78, sz - 0.55), BLACK, bevel=0.012))
canopy = sphere(0.42, (0, 0.6, sz - 0.2), GLASS, scale=(0.75, 0.75, 1.5), segs=28, rings=14)
bm = bmesh.new()
bm.from_mesh(canopy.data)
bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < 0.6 - 1e-4], context="VERTS")
bm.to_mesh(canopy.data)
bm.free()
canopy["soft"] = True
bpy.ops.object.shade_smooth()
parts.append(canopy)
parts.append(bent([(0.315 * math.sin(a), 0.605, sz - 0.2 + 0.63 * math.cos(a)) for a in (i / 32 * math.pi * 2 for i in range(33))], 0.014, CHROME))

# The rocket: its tank turned as one piece, a nose, its rings in the paint, the nozzle's throat, on
# a cradle down to the frame.
ny, nz = NOZZLE["y"], NOZZLE["z"]
prof = [(0.0, -1.98), (0.1, -1.95), (0.18, -1.88), (0.23, -1.77), (0.24, -1.65), (0.24, -0.25), (0.21, -0.2), (0.19, -0.2), (0.18, 0.0)]
tank = lathe(prof, TANK, 32)
tank.data.transform(Matrix.Translation(g(0, ny, nz)) @ Matrix.Rotation(-math.pi / 2, 4, "Z"))
parts.append(tank)
for z in (-1.5, -0.95, -0.4):
    ring = lathe([(0.243, z - 0.04), (0.256, z - 0.035), (0.256, z + 0.035), (0.243, z + 0.04)], PAINT, 32)
    ring.data.transform(Matrix.Translation(g(0, ny, nz)) @ Matrix.Rotation(-math.pi / 2, 4, "Z"))
    parts.append(ring)
throat = lathe([(0.2, -0.25), (0.2, -0.0), (0.12, 0.0), (0.12, -0.2)], DARK, 24)
throat.data.transform(Matrix.Translation(g(0, ny, nz)) @ Matrix.Rotation(-math.pi / 2, 4, "Z"))
parts.append(throat)
for k in range(4):
    a = k / 4 * math.pi * 2 + math.pi / 4
    fin = box((0.012, 0.14, 0.3), (0, 0, 0), PAINT, bevel=0.005)
    fin.data.transform(Matrix.Translation(g(0, ny, nz - 0.45)) @ Matrix.Rotation(a, 4, "Y") @ Matrix.Translation(g(0, 0.29, 0)))
    parts.append(fin)
for side in (-1, 1):
    for z in (-1.4, -0.4):
        parts.append(bent([(side * 0.2, ny - 0.15, nz + z), (side * 0.28, 0.6, nz + z)], 0.02, DARK, smooth=False))
    parts.append(bent([(side * 0.12, ny - 0.22, nz - 1.4), (side * 0.12, ny - 0.22, nz - 0.4)], 0.016, DARK, smooth=False))

# The wing on two struts over the rocket: an aerofoil and a flap behind it, end plates in the paint.
main = box((1.7, 0.045, 0.55), (0, 0, 0), CARBON, bevel=0.018, segs=2)
for v in main.data.vertices:
    t = (-v.co.y + 0.275) / 0.55  # 0 front, 1 back
    v.co.z *= 1.2 - 0.8 * t
main.data.transform(Matrix.Translation(g(0, 1.82, 2.2)) @ Matrix.Rotation(-0.18, 4, "X"))
parts.append(main)
parts.append(box((1.7, 0.03, 0.3), (0, 1.72, 2.45), CARBON, bevel=0.012, rot=(-0.4, 0, 0)))
for side in (-1, 1):
    parts.append(box((0.03, 0.42, 0.78), (side * 0.86, 1.75, 2.3), PAINT, bevel=0.012, segs=2))
    parts.append(bent([(side * 0.35, 1.18, 2.15), (side * 0.4, 1.8, 2.2)], 0.03, CARBON, smooth=False))
    parts.append(bent([(side * 0.28, 0.66, 1.9), (side * 0.35, 1.18, 2.15)], 0.025, CARBON, smooth=False))

# The parachute pack with its band, and the wheelie bar on two little wheels.
parts.append(box((0.36, 0.22, 0.3), (0, 0.42, 2.66), CHUTE, bevel=0.05, segs=3))
parts.append(box((0.37, 0.04, 0.31), (0, 0.42, 2.66), YELLOW, bevel=0.01))
parts.append(bent([(0, 0.53, 2.66), (0, 0.6, 2.5), (0.05, 0.7, 2.3)], 0.008, YELLOW))
for side in (-1, 1):
    parts.append(bent([(side * 0.25, 0.3, 2.4), (side * 0.2, 0.12, 3.3)], 0.025, CHROME, smooth=False))
    parts.append(cylinder(0.07, 0.05, (side * 0.2, 0.07, 3.32), RUBBER, verts=16))
    parts.append(cylinder(0.035, 0.055, (side * 0.2, 0.07, 3.32), CHROME, verts=12))
parts.append(bent([(-0.2, 0.12, 3.3), (0.2, 0.12, 3.3)], 0.02, CHROME, smooth=False))
parts.append(bent([(-0.24, 0.27, 2.55), (0.24, 0.27, 2.55)], 0.02, CHROME, smooth=False))


# --- wheels ---
def front_wheel(name):
    r, w = FRONT_TYRE["radius"], FRONT_TYRE["width"]
    half = w / 2
    inner = r * 0.78
    out = [lathe([(inner, -half), (r - 0.02, -half), (r, -half * 0.4), (r, half * 0.4), (r - 0.02, half), (inner, half)], RUBBER, 36, name + "_tyre")]
    out.append(lathe([(inner * 0.97, -half * 0.8), (inner, half * 0.8), (inner * 0.97, half * 0.85)], RIM, 36))
    out.append(cylinder(0.035, w * 1.3, (0, 0, 0), CHROME, verts=14))
    for i in range(18):
        a = i / 18 * math.pi * 2
        side = 1 if i % 2 else -1
        s = bent([(side * half * 0.6, 0, 0), (0, inner * 0.97 * math.cos(a), inner * 0.97 * math.sin(a))], 0.004, CHROME, smooth=False)
        out.append(s)
    return node(name, out, angle=50)


def rear_wheel(name):
    r, w = REAR_TYRE["radius"], REAR_TYRE["width"]
    half = w / 2
    inner = r * 0.55
    sh = 0.08
    prof = [(inner, -half * 0.92), (r - sh, -half), (r - sh * 0.3, -half + sh * 0.35), (r, -half + sh),
            (r, half - sh), (r - sh * 0.3, half - sh * 0.35), (r - sh, half), (inner, half * 0.92)]
    out = [lathe(prof, RUBBER, 48, name + "_tyre")]
    # A raised band of lettering's place round the sidewall (plain, no maker's name), and the rim:
    # a deep barrel, a beadlock ring with bolts, five windows in its dish, a hub.
    out.append(lathe([(r * 0.78, half + 0.002), (r * 0.86, half + 0.002)], DARK, 48))
    out.append(lathe([(inner * 0.97, -half * 0.88), (inner, half * 0.85), (inner * 1.06, half * 0.92), (inner * 1.06, half * 0.98), (inner * 0.92, half * 0.98)], RIM, 40))
    for i in range(16):
        a = i / 16 * math.pi * 2
        out.append(cylinder(0.012, 0.02, (half * 0.98, math.cos(a) * inner * 0.99, math.sin(a) * inner * 0.99), CHROME, verts=6))
    face = half * 0.35
    out.append(lathe([(inner * 0.97, face - 0.12), (inner * 0.6, face), (inner * 0.25, face + 0.02)], RIM, 40))
    for i in range(5):
        a = i / 5 * math.pi * 2
        out.append(sphere(0.055, (face + 0.004, math.cos(a) * inner * 0.62, math.sin(a) * inner * 0.62), DARK, scale=(0.3, 1.3, 1.3), segs=12, rings=6))
    out.append(lathe([(0.0, face + 0.09), (0.06, face + 0.08), (0.09, face + 0.03), (inner * 0.25, face + 0.02)], CHROME, 20))
    return node(name, out, angle=50)


wf = front_wheel("wheel_front")
wr = rear_wheel("wheel_rear")
body_node = node("body", parts, angle=35)
nodes = [body_node, wf, wr]
bake_ao(nodes)
export(os.path.join(OUT, "rocket-dragster.glb"), nodes)

for side in (-1, 1):
    for axle, tyre, w in ((FRONT_AXLE, FRONT_TYRE, wf), (REAR_AXLE, REAR_TYRE, wr)):
        c = w.copy()
        c.data = w.data
        bpy.context.scene.collection.objects.link(c)
        c.location = g(side * tyre["x"], tyre["radius"], axle)
        c.scale = (side, 1, 1)
wf.hide_render = wr.hide_render = True
cam = studio()
shoot(cam, os.path.join(OUT, "drag-q.png"), (-5.5, 2.8, -6.0), (0, 0.6, 0), 40)
shoot(cam, os.path.join(OUT, "drag-side.png"), (10, 1.1, 0), (0, 0.7, 0), 40)
shoot(cam, os.path.join(OUT, "drag-rear.png"), (3.8, 2.6, 6.2), (0, 0.7, 0.8), 40)

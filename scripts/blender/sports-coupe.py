"""World Drive's sports coupe (src/drive-app/rides/coupe.js), modelled in Blender: the same car to
the same sizes (4.4 m long, 1.9 m wide, on y = 0, facing -z), its bodywork lofted through sections
from nose to tail as one smooth shell, the greenhouse in tinted glass under a painted roof, with
wheel wells cut in, lights, intakes, a wing and five-spoke wheels.

    python scripts/blender/sports-coupe.py OUT_DIR
    node scripts/pack-ride-art.mjs OUT_DIR/sports-coupe.glb

Nodes: body (all that's fixed: the Garage repaints its "paint", the glass is see-through),
wheel_front and wheel_rear (at the axle's middle, the outside toward +x; the left ones mirrored).
The driver, steering wheel and brakes are the game's own.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import (apply_mods, bake_ao, bent, box, cylinder, export, g, join, lathe, mat, node, reset, shoot,
                 studio)
import bpy
import bmesh

OUT = sys.argv[-1]
reset()

FRONT_AXLE, REAR_AXLE = -1.36, 1.3
FRONT_TYRE = dict(radius=0.335, width=0.25, x=0.8)
REAR_TYRE = dict(radius=0.34, width=0.29, x=0.81)
SEAT = (-0.36, 0.34, 0.28)

PAINT = mat("paint", 0x2d6bff, 0.3, 0.2)
GLASS = mat("glass", 0x1a2633, 0.08, 0.4, alpha=0.55)
BLACK = mat("black", 0x0e0f11, 0.45, 0.2)
DARK = mat("dark", 0x26292e, 0.6, 0.3)
CARBON = mat("carbon", 0x1c1e22, 0.35, 0.5)
TRIMS = mat("seat", 0x15161a, 0.8)
CHROME = mat("chrome", 0x9aa1a8, 0.25, 0.9)
HEAD = mat("headlight", 0xf2f8ff, 0.2, emit=0xdfefff, strength=0.9)
TAIL = mat("taillight", 0xff2a2a, 0.3, emit=0xff1a1a, strength=0.8)
RUBBER = mat("rubber", 0x141516, 0.9)
RIM = mat("rim", 0xd5dbe1, 0.25, 0.75)

# --- the shell: sections across the car, nose to tail ---
# ( z, bottom, shoulder, top, half width, lower squareness, upper squareness )
STATIONS = [
    (-2.19, 0.3, 0.41, 0.48, 0.56, 2.4, 2.2),
    (-2.15, 0.24, 0.41, 0.52, 0.7, 2.8, 2.5),
    (-2.1, 0.21, 0.44, 0.58, 0.76, 3.2, 2.8),
    (-1.85, 0.19, 0.52, 0.66, 0.83, 3.6, 3.0),
    (-1.4, 0.19, 0.60, 0.745, 0.875, 4.0, 3.2),
    (-1.0, 0.19, 0.66, 0.795, 0.895, 4.0, 3.4),
    (-0.78, 0.19, 0.70, 0.83, 0.90, 4.0, 3.4),
    (-0.45, 0.19, 0.75, 1.04, 0.91, 4.0, 2.3),
    (-0.1, 0.19, 0.79, 1.235, 0.915, 4.0, 2.25),
    (0.3, 0.19, 0.82, 1.275, 0.925, 4.0, 2.3),
    (0.62, 0.19, 0.84, 1.245, 0.94, 4.0, 2.35),
    (0.98, 0.19, 0.86, 1.11, 0.955, 4.0, 2.6),
    (1.32, 0.19, 0.87, 0.975, 0.955, 4.0, 3.2),
    (1.72, 0.2, 0.87, 0.95, 0.925, 4.0, 3.6),
    (2.02, 0.22, 0.85, 0.955, 0.86, 3.8, 4.0),
    (2.16, 0.28, 0.79, 0.93, 0.79, 3.4, 3.4),
    (2.2, 0.34, 0.74, 0.87, 0.66, 3.0, 3.0),
]
N_LOW, N_UP = 8, 11  # points on each half section, below and above the shoulder


def catmull(p0, p1, p2, p3, t):
    t2, t3 = t * t, t * t * t
    return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3)


def stations(per=2):
    """The stations, with `per` more between each pair along a smooth curve."""
    out = []
    S = STATIONS
    for i in range(len(S) - 1):
        for k in range(per):
            t = k / per
            a, b, c, d = S[max(i - 1, 0)], S[i], S[i + 1], S[min(i + 2, len(S) - 1)]
            out.append(tuple(catmull(a[j], b[j], c[j], d[j], t) for j in range(7)))
    out.append(S[-1])
    return out


def section(z, yb, ys, yt, w, nl, nu):
    """Half a section, bottom middle to top middle: a squarish lower body to the shoulder, then a
    rounder upper body (tumblehome, roof) over it."""
    pts = []
    for i in range(N_LOW + 1):
        a = -math.pi / 2 + (math.pi / 2) * i / N_LOW
        c, s = math.cos(a), math.sin(a)
        pts.append((w * abs(c) ** (2 / nl), ys - (ys - yb) * abs(s) ** (2 / nl)))
    for i in range(1, N_UP + 1):
        a = (math.pi / 2) * i / N_UP
        c, s = math.cos(a), math.sin(a)
        pts.append((w * abs(c) ** (2 / nu), ys + (yt - ys) * abs(s) ** (2 / nu)))
    pts[0] = (0, pts[0][1])
    pts[-1] = (0, pts[-1][1])
    return pts


def shell():
    bm = bmesh.new()
    rings = []
    for st in stations():
        z = st[0]
        half = section(*st)
        ring = [(x, y) for x, y in reversed(half[1:-1])]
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
    me.materials.append(PAINT)
    me.materials.append(GLASS)
    me.materials.append(DARK)
    m = o.modifiers.new("sub", "SUBSURF")
    m.levels = 1
    apply_mods(o)
    return o


def belt(z):
    """The shoulder's height at z (the glass starts above it)."""
    S = STATIONS
    for a, b in zip(S, S[1:]):
        if a[0] <= z <= b[0]:
            t = (z - a[0]) / (b[0] - a[0])
            return a[2] + (b[2] - a[2]) * t
    return S[-1][2]


body = shell()
# The greenhouse in glass, its edges cut straight across the shell: along the belt, at the
# windscreen's and rear window's feet, under the roof, and either side of each pillar (A up the
# windscreen's sides, C behind the side windows). Everything between is glass but the roof and the
# pillars, in paint.
from mathutils import Vector

V = lambda x, y, z: Vector((x, y, z))
BELT = (V(0, 0.865, -0.2), V(0, 1, -0.02).normalized())
PILLAR = 0.034


def pillar_plane(p1, p2, glass_normal, side):
    n = (p2 - p1).cross(glass_normal).normalized()
    if n.x * side < 0:
        n = -n
    return p1, n


PILLARS = []
for side in (-1, 1):
    PILLARS.append(("A", pillar_plane(V(side * 0.74, 0.84, -0.76), V(side * 0.6, 1.22, -0.1), V(0, 0.6, -0.8), side)))
    PILLARS.append(("C", pillar_plane(V(side * 0.85, 0.9, 1.08), V(side * 0.62, 1.22, 0.6), V(0, 0.6, 0.8), side)))


def gv(v):
    return g(v.x, v.y, v.z)


def gn(n):
    return Vector((n.x, -n.z, n.y))


cuts = [BELT, (V(0, 0, -0.76), V(0, 0, 1)), (V(0, 0, 1.28), V(0, 0, 1)), (V(0, 1.19, 0), V(0, 1, 0))]
for _, (p0, n) in PILLARS:
    cuts += [(p0 + n * PILLAR, n), (p0 - n * PILLAR, n)]
bm = bmesh.new()
bm.from_mesh(body.data)
for p0, n in cuts:
    geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
    bmesh.ops.bisect_plane(bm, geom=geom, plane_co=gv(p0), plane_no=gn(n))
for f in bm.faces:
    c3 = f.calc_center_median()
    c = V(c3.x, c3.z, -c3.y)
    if not (-0.76 < c.z < 1.28 and (c - BELT[0]).dot(BELT[1]) > 0):
        continue
    paint = c.y > 1.19
    for kind, (p0, n) in PILLARS:
        near = c.z < 0.15 if kind == "A" else c.z > 0.45
        if near and abs((c - p0).dot(n)) < PILLAR:
            paint = True
    f.material_index = 0 if paint else 1
bm.to_mesh(body.data)
bm.free()

# Wheel wells cut into it, lined in dark.
for axle, tyre in ((FRONT_AXLE, FRONT_TYRE), (REAR_AXLE, REAR_TYRE)):
    for side in (-1, 1):
        cut = cylinder(tyre["radius"] + 0.07, 0.5, (side * (tyre["x"] + 0.12), tyre["radius"], axle), DARK, verts=40)
        b = body.modifiers.new("well", "BOOLEAN")
        b.operation = "DIFFERENCE"
        b.object = cut
        b.solver = "EXACT"
        b.material_mode = "TRANSFER"
        apply_mods(body)
        bpy.data.objects.remove(cut)
body.name = "shell"

parts = [body]
bpy.context.view_layer.update()
from mathutils import Vector


def hit(at, toward):
    """Where a ray from `at` (game frame) going `toward` meets the shell: ( point, normal ), Blender's."""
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
    # Its thin (game y, Blender z) axis along the surface's normal.
    q = Vector((0, 0, 1)).rotation_difference(nor)
    o.rotation_mode = "QUATERNION"
    o.rotation_quaternion = q
    o.location = loc + nor * out
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=True, rotation=True)
    return o


def line(points, side, r, material):
    """A line drawn on the shell's side: each point carried in from outside onto it."""
    on = []
    for y, z in points:
        loc, nor = hit((side * 2, y, z), (-side, 0, 0))
        if loc is not None:
            p = loc + nor * 0.002
            on.append((p.x, p.z, -p.y))
    return bent(on, r, material) if len(on) > 1 else None


for side in (-1, 1):
    # The doors' shut lines and the sill under them.
    parts.append(line([(0.3, 0.62), (0.45, 0.65), (0.62, 0.66), (0.8, 0.64)], side, 0.005, BLACK))
    parts.append(line([(0.3, -0.72), (0.5, -0.75), (0.7, -0.76)], side, 0.005, BLACK))
    parts.append(box((0.05, 0.07, 1.6), (side * 0.85, 0.215, -0.04), CARBON, bevel=0.02))
    # Lights: a slim headlight swept back along the nose, a tail light across the back.
    parts.append(stuck((0.36, 0.025, 0.11), (side * 0.55, 0.57, -3), (0, 0, 1), HEAD, bevel=0.008))
    parts.append(stuck((0.42, 0.012, 0.17), (side * 0.55, 0.57, -3), (0, 0, 1), BLACK, bevel=0.006, out=0.001))
    parts.append(stuck((0.44, 0.03, 0.06), (side * 0.45, 0.84, 3), (0, 0, -1), TAIL))
    # A mirror on a stalk.
    parts.append(box((0.1, 0.03, 0.04), (side * 0.88, 0.9, -0.62), DARK))
    parts.append(box((0.11, 0.085, 0.15), (side * 0.97, 0.92, -0.6), PAINT, bevel=0.03))
    # The intake ahead of each rear wheel, and the exhausts.
    parts.append(stuck((0.1, 0.02, 0.3), (side * 2, 0.5, 0.62), (-side, 0, 0), BLACK, out=0.002))
    parts.append(cylinder(0.05, 0.16, (side * 0.36, 0.3, 2.12), CHROME, axis="Z", verts=16))
    parts.append(cylinder(0.038, 0.17, (side * 0.36, 0.3, 2.13), BLACK, axis="Z", verts=16))
parts.append(stuck((0.5, 0.025, 0.035), (0, 0.84, 3), (0, 0, -1), TAIL))
parts.append(stuck((1.1, 0.02, 0.16), (0, 0.34, -3), (0, 0, 1), BLACK, out=0.002))
# The nose's intake, the splitter under it, the diffuser under the tail.
parts.append(box((1.62, 0.025, 0.26), (0, 0.17, -2.02), CARBON, bevel=0.01))
parts.append(box((1.3, 0.1, 0.18), (0, 0.22, 2.1), CARBON, bevel=0.02))
for x in (-0.3, 0, 0.3):
    parts.append(box((0.02, 0.09, 0.2), (x, 0.24, 2.1), CARBON))
# A wing on two stays over the ducktail, with end plates.
parts.append(box((1.56, 0.03, 0.27), (0, 1.14, 1.96), CARBON, bevel=0.012, rot=(-0.08, 0, 0)))
for side in (-1, 1):
    parts.append(box((0.03, 0.2, 0.1), (side * 0.5, 1.03, 1.95), CARBON, bevel=0.008))
    parts.append(box((0.02, 0.12, 0.3), (side * 0.78, 1.15, 1.96), CARBON, bevel=0.006))
# Two seats, low, and the dashboard.
for x in (SEAT[0], -SEAT[0]):
    parts.append(box((0.48, 0.12, 0.52), (x, SEAT[1] - 0.06, SEAT[2] - 0.05), TRIMS, bevel=0.04))
    parts.append(box((0.48, 0.62, 0.12), (x, SEAT[1] + 0.26, SEAT[2] + 0.22), TRIMS, bevel=0.05, rot=(-0.25, 0, 0)))
parts.append(box((1.3, 0.12, 0.36), (0, 0.8, -0.56), TRIMS, bevel=0.04))
# A floor under the cabin, so the glass shows a car's inside and not the road.
parts.append(box((1.7, 0.03, 1.7), (0, 0.26, 0.0), TRIMS))


# --- wheels: a low tyre, a five-spoke rim ---
def wheel(name, radius, width):
    half = width / 2
    inner = radius * 0.7
    sh = 0.04
    prof = [(inner, -half), (radius - sh, -half), (radius - sh * 0.4, -half + sh * 0.2), (radius, -half + sh * 0.7),
            (radius, half - sh * 0.7), (radius - sh * 0.4, half - sh * 0.2), (radius - sh, half), (inner, half)]
    parts = [lathe(prof, RUBBER, 36, name + "_tyre")]
    parts.append(lathe([(inner * 0.98, -half * 0.85), (inner, half * 0.7), (inner * 1.04, half * 0.82), (inner * 0.95, half * 0.86)], RIM, 32))
    parts.append(lathe([(0.0, half * 0.5), (inner * 0.25, half * 0.48), (inner * 0.3, half * 0.3)], RIM, 20))
    parts.append(cylinder(inner * 0.09, 0.02, (half * 0.5 + 0.01, 0, 0), DARK, verts=10))
    from mathutils import Matrix
    for i in range(5):
        a = i / 5 * math.pi * 2
        for off in (-0.1, 0.1):
            s = box((0.03, inner * 0.78, 0.035), (0, 0, 0), RIM, bevel=0.01)
            s.data.transform(Matrix.Translation(g(half * 0.42, 0, 0)) @ Matrix.Rotation(a + off, 4, "X") @ Matrix.Translation(g(0, inner * 0.52, 0)))
            parts.append(s)
    return node(name, parts, angle=50)


wf = wheel("wheel_front", FRONT_TYRE["radius"], FRONT_TYRE["width"])
wr = wheel("wheel_rear", REAR_TYRE["radius"], REAR_TYRE["width"])
body_node = node("body", parts, angle=35)
nodes = [body_node, wf, wr]
bake_ao(nodes)
export(os.path.join(OUT, "sports-coupe.glb"), nodes)

# Previews: wheels at their axles.
for side in (-1, 1):
    for axle, tyre, w in ((FRONT_AXLE, FRONT_TYRE, wf), (REAR_AXLE, REAR_TYRE, wr)):
        c = w.copy()
        c.data = w.data
        bpy.context.scene.collection.objects.link(c)
        c.location = g(side * tyre["x"], tyre["radius"], axle)
        c.scale = (side, 1, 1)
wf.hide_render = wr.hide_render = True
cam = studio()
shoot(cam, os.path.join(OUT, "coupe-q.png"), (-4.6, 2.2, -5.2), (0, 0.6, 0), 45)
shoot(cam, os.path.join(OUT, "coupe-side.png"), (7.5, 1.0, 0), (0, 0.6, 0), 40)
shoot(cam, os.path.join(OUT, "coupe-rear.png"), (3.8, 2.0, 5.0), (0, 0.6, 0), 45)

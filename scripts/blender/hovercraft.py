"""World Drive's hovercraft (src/drive-app/rides/hovercraft.js), modelled in Blender: the same sport
hovercraft to the same sizes (4.2 m long, 2.1 m wide, 1.9 m to the top of its duct, floating over
y = 0, facing -z). Its hull is lofted through sections from bow to stern as one moulded shell, the
cockpit sunk into it, on a fat rubber skirt with fingers round its foot; a wrapped windscreen, a
saddle, handlebars, the engine's housing and the ducted fan.

    python scripts/blender/hovercraft.py OUT_DIR
    node scripts/pack-ride-art.mjs OUT_DIR/hovercraft.glb

Nodes: body (all that's fixed: the Garage repaints its "paint", and its "rim" the duct), fan (at its
centre, turning about z) and rudder (one, at the front edge it swings about). The driver is the
game's own, as is the shadow under it.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import (_curve_object, apply_mods, bake_ao, bent, box, cylinder, export, g, lathe, mat, node, panel, reset,
                 shoot, studio, to_mesh)
import bpy
import bmesh
from mathutils import Matrix, Vector

OUT = sys.argv[-1]
reset()

HOVER = 0.16  # the game floats it this high; the previews do too
FAN = dict(y=1.26, z=1.52, radius=0.7, depth=0.5)
RUDDERS = (-0.4, 0, 0.4)

PAINT = mat("paint", 0xffc21a, 0.3, 0.2)
RIM = mat("rim", 0xd5dbe1, 0.3, 0.6)
GLASS = mat("glass", 0x1a2633, 0.08, 0.4, alpha=0.55)
SKIRT = mat("skirt", 0x1c1e21, 0.75)
BLACK = mat("black", 0x0e0f11, 0.5, 0.2)
DARK = mat("dark", 0x26292e, 0.6, 0.3)
LINING = mat("lining", 0x2a2d31, 0.6)
SEAT = mat("seat", 0x15161a, 0.8)
CHROME = mat("chrome", 0x9aa1a8, 0.25, 0.9)
BLADE = mat("blade", 0x30343a, 0.5, 0.4)
HEAD = mat("headlight", 0xf2f8ff, 0.2, emit=0xdfefff, strength=0.9)
TAIL = mat("taillight", 0xff2a2a, 0.3, emit=0xff1a1a, strength=0.8)

# --- the hull: sections from bow to stern ---
# ( z, half width, bottom, top ): the cowl over the bow rising to the windscreen, then the gunwales.
STATIONS = [
    (-2.06, 0.08, 0.4, 0.5),
    (-2.0, 0.3, 0.36, 0.54),
    (-1.85, 0.5, 0.34, 0.6),
    (-1.6, 0.72, 0.33, 0.7),
    (-1.3, 0.88, 0.33, 0.8),
    (-1.0, 0.96, 0.33, 0.87),
    (-0.72, 0.98, 0.33, 0.91),
    (-0.4, 0.98, 0.33, 0.89),
    (0.4, 0.98, 0.33, 0.87),
    (1.2, 0.98, 0.33, 0.87),
    (1.86, 0.98, 0.33, 0.87),
    (1.94, 0.95, 0.34, 0.85),
    (1.97, 0.88, 0.37, 0.8),
]
N_LOW, N_UP = 7, 9


def section(w, yb, yt):
    ys = yt - 0.14
    pts = []
    for i in range(N_LOW + 1):
        a = -math.pi / 2 + (math.pi / 2) * i / N_LOW
        c, s = math.cos(a), math.sin(a)
        pts.append((w * abs(c) ** (2 / 4.5), ys - (ys - yb) * abs(s) ** (2 / 4.5)))
    for i in range(1, N_UP + 1):
        a = (math.pi / 2) * i / N_UP
        c, s = math.cos(a), math.sin(a)
        pts.append((w * abs(c) ** (2 / 3.2), ys + (yt - ys) * abs(s) ** (2 / 3.2)))
    pts[0] = (0, pts[0][1])
    pts[-1] = (0, pts[-1][1])
    return pts


def catmull(p0, p1, p2, p3, t):
    t2, t3 = t * t, t * t * t
    return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3)


def stations(per=2):
    out = []
    S = STATIONS
    for i in range(len(S) - 1):
        for k in range(per):
            t = k / per
            a, b, c, d = S[max(i - 1, 0)], S[i], S[i + 1], S[min(i + 2, len(S) - 1)]
            out.append(tuple(catmull(a[j], b[j], c[j], d[j], t) for j in range(4)))
    out.append(S[-1])
    return out


def hull():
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
    me = bpy.data.meshes.new("hull")
    bm.to_mesh(me)
    o = bpy.data.objects.new("hull", me)
    bpy.context.scene.collection.objects.link(o)
    me.materials.append(PAINT)
    m = o.modifiers.new("sub", "SUBSURF")
    m.levels = 1
    apply_mods(o)
    return o


body = hull()


def cut_with(cutter):
    b = body.modifiers.new("cut", "BOOLEAN")
    b.operation = "DIFFERENCE"
    b.object = cutter
    b.solver = "EXACT"
    b.material_mode = "TRANSFER"
    apply_mods(body)
    bpy.data.objects.remove(cutter)


# The cockpit sunk into it, its floor and sides lined in dark.
cut_with(box((1.6, 0.8, 1.5), (0, 1.0, 0.13), DARK, bevel=0.08, segs=3))
parts = [body]

# The skirt: a fat rubber tube round the hull's foot, a little flattened, with fingers round its
# bottom where it meets the ground.
OUTLINE = [(0.98, 1.95), (0.98, -0.9), (0.78, -1.55), (0.44, -1.9), (0, -2.05), (-0.44, -1.9), (-0.78, -1.55), (-0.98, -0.9), (-0.98, 1.95)]


def ring_points(inset, scale_x=1.04, scale_z=1.02, steps=96):
    """The outline drawn in, as a smooth closed loop of ( x, z )."""
    pts = []
    for x, z in OUTLINE:
        w = 0.98 - inset
        pts.append((x * (w / 0.98) * scale_x, (z - inset if z > 0 else z + inset * 0.6) * scale_z))
    # The back corners rounded too: a closed Catmull-Rom loop, sampled evenly-ish.
    out = []
    n = len(pts)
    for i in range(n):
        p0, p1, p2, p3 = (Vector(pts[(i + k) % n]) for k in (-1, 0, 1, 2))
        seg = max(2, int((p2 - p1).length * steps / 14))
        for k in range(seg):
            out.append(catmull(p0, p1, p2, p3, k / seg))
    return out


loop = ring_points(0.12)
skirt = _curve_object("skirt", [[g(p.x, 0.2, p.y) for p in loop]], SKIRT, bevel=0.22, resolution=3, cyclic=True)
skirt = to_mesh(skirt)
skirt.data.transform(Matrix.Translation(g(0, 0.2, 0)) @ Matrix.Scale(0.85, 4, (0, 0, 1)) @ Matrix.Translation(-g(0, 0.2, 0)))
parts.append(skirt)
fingers = ring_points(0.12, 1.04 * 1.12, 1.02 * 1.06, steps=60)
for i, p in enumerate(fingers):
    q = fingers[(i + 1) % len(fingers)]
    d = (q - p)
    a = math.atan2(d.x, d.y)
    f = box((0.05, 0.12, 0.14), (0, 0, 0), SKIRT, bevel=0.025, segs=2)
    f.data.transform(Matrix.Translation(g(p.x, 0.07, p.y)) @ Matrix.Rotation(a, 4, "Z"))
    parts.append(f)
bpy.context.view_layer.update()


def hit(at, toward):
    d = g(*toward).normalized()
    ok, loc, nor, _ = body.ray_cast(g(*at), d)
    return (loc, nor) if ok else (None, None)


# A rub rail round the hull's waist: each point of it carried in from outside onto the hull.
rail_pts = []
for p in ring_points(0.0, 1.0, 1.0, steps=60):
    loc, nor = hit((p.x * 1.6, 0.56, p.y * 1.3), (-p.x, 0, -p.y))
    if loc is not None:
        rail_pts.append(loc + nor * 0.012)
parts.append(to_mesh(_curve_object("rail", [rail_pts], BLACK, bevel=0.028, resolution=2, cyclic=True)))

# The windscreen, wrapped round the front of the cockpit and leaning back, its top edged in black.
def screen_point(u, v):
    x = u * 0.66
    z = -0.7 - 0.16 * (1 - u * u) + v * 0.3
    return (x, 0.88 + v * 0.34, z)


bm = bmesh.new()
grid = [[bm.verts.new(g(*screen_point(-1 + 2 * i / 16, j / 4))) for j in range(5)] for i in range(17)]
for i in range(16):
    for j in range(4):
        bm.faces.new((grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]))
me = bpy.data.meshes.new("screen")
bm.to_mesh(me)
scr = bpy.data.objects.new("screen", me)
bpy.context.scene.collection.objects.link(scr)
me.materials.append(GLASS)
sol = scr.modifiers.new("solid", "SOLIDIFY")
sol.thickness = 0.012
apply_mods(scr)
parts.append(scr)
parts.append(bent([screen_point(-1 + 2 * i / 16, 1) for i in range(17)], 0.018, BLACK))

# The saddle and its back, the floor mat, the handlebars on their column.
parts.append(box((0.5, 0.2, 1.0), (0, 0.7, 0.25), SEAT, bevel=0.08, segs=3))
parts.append(box((0.56, 0.36, 0.12), (0, 0.95, 0.8), SEAT, bevel=0.05, segs=3, rot=(0.2, 0, 0)))
parts.append(box((1.4, 0.02, 1.3), (0, 0.61, 0.1), BLACK, bevel=0.01))
parts.append(bent([(0, 0.62, -0.52), (0, 1.05, -0.34)], 0.035, DARK, smooth=False))
parts.append(bent([(-0.34, 1.07, -0.28), (-0.16, 1.07, -0.32), (0.16, 1.07, -0.32), (0.34, 1.07, -0.28)], 0.022, CHROME))
for side in (-1, 1):
    parts.append(cylinder(0.032, 0.13, (side * 0.32, 1.07, -0.28), BLACK, verts=12))
parts.append(box((0.2, 0.08, 0.06), (0, 1.07, -0.34), DARK, bevel=0.02))

# The engine's housing behind the seat, under the duct, rounded, with louvres.
house = panel([(0.86, 0.58), (0.95, 0.9), (1.3, 1.0), (1.9, 1.0), (1.9, 0.58)], -0.62, 0.62, PAINT, bevel=0.07, name="house")
parts.append(house)
for k in range(4):
    parts.append(box((0.8, 0.02, 0.05), (0, 1.005, 1.0 + k * 0.1), BLACK, bevel=0.008))

# Lights: on the bow's cheeks, and at the stern.
for side in (-1, 1):
    loc, nor = hit((side * 0.9, 0.66, -2.6), (-side * 0.5, 0, 1))
    if loc is not None:
        lamp = box((0.24, 0.03, 0.08), (0, 0, 0), HEAD, bevel=0.012)
        lamp.data.transform(Matrix.Translation(loc + nor * 0.004) @ Vector((0, 0, 1)).rotation_difference(nor).to_matrix().to_4x4())
        parts.append(lamp)
    parts.append(box((0.16, 0.08, 0.04), (side * 0.82, 0.74, 1.97), TAIL, bevel=0.015))
parts.append(box((1.6, 0.05, 0.06), (0, 0.6, 1.97), BLACK, bevel=0.015))

# The duct: a ring with rounded lips (in the rims' colour), its inside dark, a guard across its front
# and struts down to the housing.
fy, fz, fr, fd = FAN["y"], FAN["z"], FAN["radius"], FAN["depth"]


def about_z(o, y, z):
    """A lathe turned about x, turned to stand about z, its middle at ( 0, y, z )."""
    o.data.transform(Matrix.Translation(g(0, y, z)) @ Matrix.Rotation(-math.pi / 2, 4, "Z"))
    return o


h = fd / 2
parts.append(about_z(lathe([(fr, -h), (fr + 0.04, -h - 0.04), (fr + 0.09, -h - 0.02), (fr + 0.1, -h + 0.06), (fr + 0.08, h - 0.04), (fr + 0.07, h), (fr + 0.02, h + 0.02), (fr, h)], RIM, 48), fy, fz))
parts.append(about_z(lathe([(fr, h), (fr - 0.005, 0), (fr, -h)], LINING, 48), fy, fz))
for r in (fr * 0.45, fr * 0.8):
    pts = [g(r * math.cos(a), fy + r * math.sin(a), fz - h - 0.05) for a in (i / 40 * math.pi * 2 for i in range(40))]
    parts.append(to_mesh(_curve_object("guard", [pts], CHROME, bevel=0.012, resolution=1, cyclic=True)))
for a in (0, math.pi / 2):
    c, s = math.cos(a) * fr * 1.02, math.sin(a) * fr * 1.02
    parts.append(bent([(-c, fy - s, fz - h - 0.05), (c, fy + s, fz - h - 0.05)], 0.012, CHROME, smooth=False))
for side in (-1, 1):
    parts.append(bent([(side * 0.5, 0.97, fz - 0.15), (side * fr * 0.98, fy - 0.25, fz)], 0.04, DARK, smooth=False))
    parts.append(bent([(side * 0.5, 0.97, fz + 0.15), (side * fr * 0.98, fy - 0.25, fz + 0.05)], 0.03, DARK, smooth=False))
# The rudders' hinge posts, above and below them.
for x in RUDDERS:
    parts.append(cylinder(0.025, 0.06, (x, fy + fr * 0.76, fz + h + 0.08), DARK, axis="Y", verts=8))


# --- the fan: a hub and seven swept blades, pitched ---
def fan():
    out = [cylinder(0.11, 0.22, (0, fy, fz), DARK, axis="Z", verts=20)]
    out.append(lathe([(0.0, -0.22), (0.07, -0.2), (0.11, -0.12), (0.11, -0.1)], CHROME, 20))
    out[-1].data.transform(Matrix.Translation(g(0, fy, fz)) @ Matrix.Rotation(-math.pi / 2, 4, "Z"))
    for i in range(7):
        a = i / 7 * math.pi * 2
        b = box((0.15, fr * 0.84, 0.022), (0, 0, 0), BLADE, bevel=0.008)
        # Narrower at the tip, swept back a little.
        for v in b.data.vertices:
            t = (v.co.z + fr * 0.42) / (fr * 0.84)
            v.co.x = v.co.x * (1.15 - 0.45 * t) + 0.03 * t * t
        b.data.transform(Matrix.Translation(g(0, fy, fz)) @ Matrix.Rotation(-a, 4, "Y") @ Matrix.Translation(g(0, fr * 0.5, 0)) @ Matrix.Rotation(0.5, 4, "Z"))
        out.append(b)
    return node("fan", out, pivot=(0, fy, fz), angle=40)


# --- a rudder: an aerofoil blade hung behind the duct, in the rims' colour ---
def rudder():
    z0 = fz + h + 0.08
    b = box((0.04, fr * 1.45, 0.3), (0, fy, z0 + 0.15), RIM, bevel=0.018, segs=3)
    for v in b.data.vertices:
        t = (-v.co.y - z0) / 0.3  # 0 at its front edge, 1 at its back
        v.co.x *= 1.1 - 0.8 * max(0.0, t)
    return node("rudder", [b], pivot=(0, fy, z0), angle=60)


fan_node = fan()
rudder_node = rudder()
body_node = node("body", parts, angle=35)
nodes = [body_node, fan_node, rudder_node]
bake_ao(nodes, ground=False)
export(os.path.join(OUT, "hovercraft.glb"), nodes)

# Previews: floating, the rudders in place.
for o in nodes:
    o.location.z += HOVER
fan_node.location = g(0, fy + HOVER, fz)
rudder_node.hide_render = True
for x in RUDDERS:
    c = rudder_node.copy()
    c.data = rudder_node.data
    bpy.context.scene.collection.objects.link(c)
    c.location = g(x, fy + HOVER, fz + h + 0.08)
    c.hide_render = False
cam = studio()
shoot(cam, os.path.join(OUT, "hover-q.png"), (-4.8, 2.6, -5.4), (0, 0.7, 0), 45)
shoot(cam, os.path.join(OUT, "hover-side.png"), (8, 1.2, 0), (0, 0.8, 0), 40)
shoot(cam, os.path.join(OUT, "hover-rear.png"), (3.6, 2.8, 5.6), (0, 0.8, 0.5), 45)

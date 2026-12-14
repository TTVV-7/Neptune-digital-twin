"""World Drive's driver and rider, modelled in Blender: one smooth figure on a skeleton, sitting, that
every ride drawn in code puts in its seat and poses (src/drive-app/rides/figure.js): hands to its
wheel or bars, feet to its pedals, leaning as it leans.

    python scripts/blender/figure.py OUT_DIR
    node scripts/pack-ride-art.mjs OUT_DIR/figure.glb

Nodes: figure (the skeleton, its root at the hips' middle, with the suit, gloves, boots and skin
skinned to it), helmet, visor and cap (put on its head bone by the game). Sizes are a 1.75 m adult's.
The suit is white, coloured by the game for each ride.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import apply_mods, bake_ao, blob, decimate, export, g, mat, reset, shoot, sphere, studio
import bpy
import bmesh

OUT = sys.argv[-1]
reset()

SUIT = mat("suit", 0xf2f2f2, 0.7)
GLOVE = mat("glove", 0x1d1f23, 0.8)
BOOT = mat("boot", 0x15171a, 0.6)
SKIN = mat("skin", 0xe0ac86, 0.65)
HELMET = mat("helmet", 0xf3f5f7, 0.22, 0.1)
VISOR = mat("visor", 0x10161f, 0.05, 0.9)
CAP = mat("cap", 0xf0f0f0, 0.66)
PEAK = mat("peak", 0x15171b, 0.6)

# The joints, sitting (game frame, from the hips' middle): left is -x.
J = {
    "hips": (0, 0, 0.02),
    "spine": (0, 0.12, 0.03),
    "chest": (0, 0.32, 0.04),
    "neck": (0, 0.56, 0.04),
    "head": (0, 0.66, 0.03),
    "head_end": (0, 0.86, 0.02),
}
for s, n in ((-1, "L"), (1, "R")):
    J.update({
        f"shoulder_{n}": (s * 0.07, 0.5, 0.04),
        f"upperarm_{n}": (s * 0.19, 0.5, 0.04),
        f"forearm_{n}": (s * 0.21, 0.24, 0.03),
        f"hand_{n}": (s * 0.2, 0.25, -0.22),
        f"hand_end_{n}": (s * 0.2, 0.25, -0.31),
        f"thigh_{n}": (s * 0.1, 0.0, 0.02),
        f"shin_{n}": (s * 0.11, 0.02, -0.42),
        f"foot_{n}": (s * 0.11, -0.4, -0.44),
        f"toe_{n}": (s * 0.11, -0.45, -0.6),
    })


def smooth_mesh(o, voxel=0.008, target=2000, iterations=8):
    """Overlapping parts melted into one clean skin: voxel remeshed, smoothed, then thinned."""
    r = o.modifiers.new("remesh", "REMESH")
    r.mode = "VOXEL"
    r.voxel_size = voxel
    s = o.modifiers.new("smooth", "CORRECTIVE_SMOOTH")
    s.iterations = iterations
    s.use_only_smooth = True
    apply_mods(o)
    n = sum(len(p.vertices) - 2 for p in o.data.polygons)
    o = decimate(o, min(1, target / max(n, 1)))
    bpy.ops.object.shade_smooth()
    return o


def skinned(name, pts, edges, material, sub=2):
    """A body grown round a stick figure (Blender's skin modifier): pts are ( at, ( rx, ry ) ), rx
    across and ry front to back on an upright stick; edges join them by index."""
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
    m.levels = m.render_levels = sub
    o.data.materials.append(material)
    return apply_mods(o)


def stick(name, chain, material):
    """One limb or part as a chain of ( at, r )."""
    return skinned(name, chain, [(i, i + 1) for i in range(len(chain) - 1)], material)


def lerp(a, b, t):
    return tuple(a[k] + (b[k] - a[k]) * t for k in range(3))


# The suit: one stick figure, grown and melted smooth.
pts = [
    ((0, 0.05, 0.04), (0.165, 0.115)),   # 0 hips
    ((0, 0.19, 0.04), (0.15, 0.1)),      # 1 waist
    ((0, 0.34, 0.045), (0.175, 0.115)),  # 2 chest
    ((0, 0.46, 0.04), (0.16, 0.1)),      # 3 shoulders' line
    ((0, 0.56, 0.04), 0.056),            # 4 neck
    ((0, 0.645, 0.035), 0.052),          # 5 collar's top
]
edges = [(0, 1), (1, 2), (2, 3), (3, 4), (4, 5)]
for s_, n in ((-1, "L"), (1, "R")):
    i = len(pts)
    sh, el, wr = J[f"upperarm_{n}"], J[f"forearm_{n}"], J[f"hand_{n}"]
    hp, kn, an = J[f"thigh_{n}"], J[f"shin_{n}"], J[f"foot_{n}"]
    pts += [
        ((s_ * 0.17, 0.49, 0.04), 0.068),     # i   shoulder
        (lerp(sh, el, 0.45), 0.05),           # i+1 upper arm
        (el, 0.042),                          # i+2 elbow
        (lerp(el, wr, 0.45), 0.041),          # i+3 forearm
        (lerp(el, wr, 0.92), 0.033),          # i+4 wrist
        ((s_ * 0.095, 0.02, 0.0), 0.092),     # i+5 hip
        (lerp(hp, kn, 0.45), 0.077),          # i+6 thigh
        (lerp(hp, kn, 0.93), 0.058),          # i+7 knee
        (lerp(kn, an, 0.35), 0.056),          # i+8 calf
        (lerp(kn, an, 0.9), 0.04),            # i+9 ankle
    ]
    edges += [(3, i), (i, i + 1), (i + 1, i + 2), (i + 2, i + 3), (i + 3, i + 4),
              (0, i + 5), (i + 5, i + 6), (i + 6, i + 7), (i + 7, i + 8), (i + 8, i + 9)]
body = smooth_mesh(skinned("suit", pts, edges, SUIT), voxel=0.008, target=3600)
body.name = "suit"

# Gloves (mittens with a thumb) and boots, each melted from a few parts.
parts = []
for s_, n in ((-1, "L"), (1, "R")):
    h, e, el = J[f"hand_{n}"], J[f"hand_end_{n}"], J[f"forearm_{n}"]
    parts.append(stick("cuff", [(lerp(el, h, 0.84), 0.038), (lerp(el, h, 1.0), 0.04)], GLOVE))
    parts.append(sphere(0.048, lerp(h, e, 0.45), GLOVE, scale=(0.72, 0.6, 1.25)))
    parts.append(sphere(0.022, (h[0] - s_ * 0.03, h[1] + 0.02, h[2] - 0.04), GLOVE, scale=(1, 1, 1.4)))
from lib import join
glove = smooth_mesh(join(parts, "gloves"), voxel=0.006, target=700, iterations=4)
parts = []
for s_, n in ((-1, "L"), (1, "R")):
    f, t = J[f"foot_{n}"], J[f"toe_{n}"]
    parts.append(stick("shaft", [((f[0], f[1] + 0.09, f[2]), 0.047), ((f[0], f[1] - 0.03, f[2]), 0.05)], BOOT))
    parts.append(sphere(0.06, (f[0], f[1] - 0.045, (f[2] + t[2]) / 2 + 0.005), BOOT, scale=(0.75, 0.62, 1.55)))
boot = smooth_mesh(join(parts, "boots"), voxel=0.007, target=800, iterations=4)
# A head under the helmet (or cap): skin, with a nose, ears and eyes so a cap's driver has a face.
parts = [
    sphere(0.095, (0, 0.765, 0.035), SKIN, scale=(0.88, 1.08, 1.0), segs=24, rings=14),
    sphere(0.07, (0, 0.7, 0.0), SKIN, scale=(0.84, 0.85, 1.0)),
    sphere(0.017, (0, 0.735, -0.082), SKIN, scale=(0.75, 1.3, 1.1)),
    stick("neck", [((0, 0.58, 0.04), 0.047), ((0, 0.7, 0.035), 0.046)], SKIN),
]
for s_ in (-1, 1):
    parts.append(sphere(0.026, (s_ * 0.084, 0.75, 0.04), SKIN, scale=(0.45, 1.2, 0.85)))
head = smooth_mesh(join(parts, "skin"), voxel=0.005, target=1000, iterations=4)
EYE = mat("eye", 0x16181c, 0.3)
eyes = [sphere(0.0105, (s_ * 0.032, 0.77, -0.066), EYE, scale=(1, 1.1, 0.7), segs=10, rings=8) for s_ in (-1, 1)]
head = join([head] + eyes, "skin")
bpy.ops.object.shade_smooth()

# --- the skeleton ---
arm_data = bpy.data.armatures.new("figure")
rig = bpy.data.objects.new("figure", arm_data)
bpy.context.scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode="EDIT")
eb = arm_data.edit_bones


def bone(name, a, b, parent=None, connect=False):
    x = eb.new(name)
    x.head = g(*J[a])
    x.tail = g(*J[b])
    if parent:
        x.parent = eb[parent]
        x.use_connect = connect
    return x


bone("hips", "hips", "spine")
bone("spine", "spine", "chest", "hips", True)
bone("chest", "chest", "neck", "spine", True)
bone("neck", "neck", "head", "chest", True)
bone("head", "head", "head_end", "neck", True)
for n in ("L", "R"):
    bone(f"shoulder_{n}", "neck", f"upperarm_{n}", "chest")
    eb[f"shoulder_{n}"].head = g(*J[f"shoulder_{n}"])
    bone(f"upperarm_{n}", f"upperarm_{n}", f"forearm_{n}", f"shoulder_{n}", True)
    bone(f"forearm_{n}", f"forearm_{n}", f"hand_{n}", f"upperarm_{n}", True)
    bone(f"hand_{n}", f"hand_{n}", f"hand_end_{n}", f"forearm_{n}", True)
    bone(f"thigh_{n}", f"thigh_{n}", f"shin_{n}", "hips")
    bone(f"shin_{n}", f"shin_{n}", f"foot_{n}", f"thigh_{n}", True)
    bone(f"foot_{n}", f"foot_{n}", f"toe_{n}", f"shin_{n}", True)
bpy.ops.object.mode_set(mode="OBJECT")

# Skinned by the bones' heat: each mesh follows the bones nearest it.
for o in (body, glove, boot, head):
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    rig.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.parent_set(type="ARMATURE_AUTO")
    print("SKINNED", o.name, len(o.vertex_groups), "groups")

# The hands, feet and head go with their own bone alone (heat can share a glove with the forearm).
def only(o, groups):
    for vg in o.vertex_groups:
        pass
    keep = {name: o.vertex_groups[name].index for name in groups if name in o.vertex_groups}
    for v in o.data.vertices:
        best = None
        for gr in v.groups:
            nm = o.vertex_groups[gr.group].name
            if nm in keep and (best is None or gr.weight > best[1]):
                best = (nm, gr.weight)
        for gr in list(v.groups):
            o.vertex_groups[gr.group].remove([v.index])
        if best is None:
            # nearest of the kept bones' heads
            best = (min(groups, key=lambda b: (v.co - rig.data.bones[b].head_local).length), 1)
        o.vertex_groups[best[0]].add([v.index], 1.0, "REPLACE")


for name in ("hand_L", "hand_R", "foot_L", "foot_R", "head", "neck", "forearm_L", "forearm_R", "shin_L", "shin_R"):
    for o in (glove, boot, head):
        if name not in o.vertex_groups:
            o.vertex_groups.new(name=name)
only(glove, ["hand_L", "hand_R"])
only(boot, ["foot_L", "foot_R"])
only(head, ["head"])

# --- the cyclist's kit (the road bike's rider): the suit again, as a jersey with short sleeves and
# a white band, bib shorts to above the knee, bare arms and legs, white socks; white shoes ---
JERSEY = mat("jersey", 0x1767d6, 0.65)
BAND = mat("band", 0xf4f6f8, 0.6)
SHORTS = mat("shorts", 0x111317, 0.6)
SOCK = mat("sock", 0xf2f3f5, 0.7)
SHOE = mat("shoe", 0xf2f3f5, 0.4)
from mathutils import Vector


def along(p, a, b):
    """How far along a to b (0..1) p is, and how far from that segment."""
    a, b = Vector(J[a]), Vector(J[b])
    d = b - a
    t = max(0.0, min(1.0, (p - a).dot(d) / d.length_squared))
    return t, (a + d * t - p).length


def dup(o, name):
    c = o.copy()
    c.data = o.data.copy()
    c.name = name
    bpy.context.scene.collection.objects.link(c)
    return c


kit = dup(body, "kit")
kit.data.materials.clear()
for m_ in (JERSEY, BAND, SHORTS, SKIN, SOCK):
    kit.data.materials.append(m_)
RADIUS = {"upper": 0.05, "fore": 0.04, "thigh": 0.075, "shin": 0.055}


def region(p):
    """Which part of the body a point is on (torso, neck, upper, fore, thigh, shin), how far along
    it, and its side."""
    best = None
    for n in ("L", "R"):
        for part, a_, b_ in (("upper", f"upperarm_{n}", f"forearm_{n}"), ("fore", f"forearm_{n}", f"hand_{n}"),
                             ("thigh", f"thigh_{n}", f"shin_{n}"), ("shin", f"shin_{n}", f"foot_{n}")):
            t, d = along(p, a_, b_)
            d -= RADIUS[part]
            if best is None or d < best[2]:
                best = (part, t, d, n, a_, b_)
    t, d = along(p, "hips", "neck")
    if d - 0.13 < best[2] or p.y > 0.55:
        return ("neck" if p.y > 0.56 else "torso"), t, None, None, None
    return best[0], best[1], best[3], best[4], best[5]


def colour(p):
    part, t = region(p)[:2]
    if part == "torso":
        return 2 if p.y < 0.13 else (1 if 0.29 < p.y < 0.335 else 0)
    if part == "neck":
        return 3
    if part == "upper":
        return 0 if t < 0.5 else 3
    if part == "fore":
        return 3
    if part == "thigh":
        return 2 if t < 0.72 else 3
    return 4 if t > 0.78 else 3


# Cut straight across the limbs and torso where the colours change, so each edge is clean.
def centre(f):
    c3 = f.calc_center_median()
    return Vector((c3.x, c3.z, -c3.y))


bmk = bmesh.new()
bmk.from_mesh(kit.data)
cuts = [("torso", None, Vector((0, y_, 0)), Vector((0, 1, 0))) for y_ in (0.13, 0.29, 0.335)]
cuts.append(("neck", None, Vector((0, 0.56, 0)), Vector((0, 1, 0))))
for n in ("L", "R"):
    for part, a_, b_, t in (("upper", f"upperarm_{n}", f"forearm_{n}", 0.5), ("thigh", f"thigh_{n}", f"shin_{n}", 0.72),
                            ("shin", f"shin_{n}", f"foot_{n}", 0.78)):
        A, B = Vector(J[a_]), Vector(J[b_])
        cuts.append((part, n, A + (B - A) * t, (B - A).normalized()))
for part, n, co, no in cuts:
    parts_ = ("torso", "neck") if part == "neck" else (part,)
    faces = [f for f in bmk.faces if (lambda r: r[0] in parts_ and (n is None or r[2] == n))(region(centre(f)))]
    geom = list({v for f in faces for v in f.verts}) + list({e for f in faces for e in f.edges}) + faces
    bmesh.ops.bisect_plane(bmk, geom=geom, plane_co=g(*co), plane_no=Vector((no.x, -no.z, no.y)))
for f in bmk.faces:
    f.material_index = colour(centre(f))
bmk.to_mesh(kit.data)
bmk.free()
shoes = dup(boot, "shoes")
shoes.data.materials.clear()
shoes.data.materials.append(SHOE)

# --- helmet, visor and cap: fixed to the head bone by the game, each its own node at the head's joint ---
from lib import recentre
hp = (0, 0.75, 0.03)
helmet = sphere(0.14, hp, HELMET, scale=(1, 0.97, 1.08), segs=28, rings=16)
helmet.name = "helmet"
bmh = bmesh.new()
bmh.from_mesh(helmet.data)
c = g(*hp)
# Open at the bottom, round the neck.
bmesh.ops.delete(bmh, geom=[f for f in bmh.faces if (f.calc_center_median() - c).z < -0.1], context="FACES")
bmh.to_mesh(helmet.data)
bpy.context.view_layer.objects.active = helmet
bpy.ops.object.select_all(action="DESELECT")
helmet.select_set(True)
bpy.ops.object.shade_smooth()
visor = sphere(0.1435, hp, VISOR, scale=(1, 0.97, 1.08), segs=28, rings=16)
visor.name = "visor"
bmv = bmesh.new()
bmv.from_mesh(visor.data)
bmesh.ops.delete(bmv, geom=[f for f in bmv.faces if not (lambda d: d.y > 0.05 and abs(d.x) < 0.115 and -0.04 < d.z < 0.045)(f.calc_center_median() - c)], context="FACES")
bmv.to_mesh(visor.data)
bpy.ops.object.select_all(action="DESELECT")
visor.select_set(True)
bpy.ops.object.shade_smooth()
cap = sphere(0.106, (0, 0.785, 0.035), CAP, scale=(0.96, 0.85, 1.03), segs=24, rings=12)
bmc = bmesh.new()
bmc.from_mesh(cap.data)
cc = g(0, 0.785, 0.035)
bmesh.ops.delete(bmc, geom=[f for f in bmc.faces if (f.calc_center_median() - cc).z < -0.005], context="FACES")
bmc.to_mesh(cap.data)
from lib import cylinder
peak = cylinder(0.085, 0.01, (0, 0.79, -0.06), PEAK, axis="Y", verts=20)
bmp = bmesh.new()
bmp.from_mesh(peak.data)
bmesh.ops.delete(bmp, geom=[v for v in bmp.verts if v.co.y < g(0, 0.79, -0.06).y - 0.0], context="VERTS")
bmp.to_mesh(peak.data)
cap = join([cap, peak], "cap")
bpy.ops.object.shade_smooth()
# A road helmet: a long shell over the top, dark vents along it, and wraparound glasses.
RHELM = mat("road_helmet", 0xf4f6f8, 0.3)
VENT = mat("vent", 0x1a1c20, 0.6)
GLASSES = mat("glasses", 0x10161f, 0.05, 0.9)
rh = sphere(0.118, (0, 0.77, 0.045), RHELM, scale=(0.98, 0.85, 1.28), segs=28, rings=16)
bmr = bmesh.new()
bmr.from_mesh(rh.data)
rc = g(0, 0.77, 0.045)
bmesh.ops.delete(bmr, geom=[f for f in bmr.faces if (f.calc_center_median() - rc).z < -0.005], context="FACES")
bmr.to_mesh(rh.data)
solid = rh.modifiers.new("solid", "SOLIDIFY")
solid.thickness = 0.012
from lib import apply_mods, bent
apply_mods(rh)
road = [rh]
for x in (-0.04, 0, 0.04):
    pts = []
    for k in range(9):
        a_ = math.radians(35 + k * 12)
        pts.append((x * 1.05, 0.77 + 0.123 * 0.85 * math.sin(a_), 0.045 + 0.123 * 1.28 * math.cos(a_)))
    road.append(bent(pts, 0.011, VENT))
gl = sphere(0.094, (0, 0.765, 0.03), GLASSES, scale=(0.95, 1.05, 1.02), segs=24, rings=14)
bmg = bmesh.new()
bmg.from_mesh(gl.data)
gc = g(0, 0.765, 0.03)
bmesh.ops.delete(bmg, geom=[f for f in bmg.faces if not (lambda d: d.y > 0.02 and -0.012 < d.z < 0.028)(f.calc_center_median() - gc)], context="FACES")
bmg.to_mesh(gl.data)
road.append(gl)
road_helmet = join(road, "road_helmet")
bpy.ops.object.shade_smooth()
for o in (helmet, visor, cap, road_helmet):
    recentre(o, J["head"])

bake_ao([body, glove, boot, head, kit, shoes], floor=0.55, ground=False)
for o in (body, glove, boot, head, kit, shoes):
    o.select_set(True)
rig.select_set(True)
export(os.path.join(OUT, "figure.glb"), [rig, body, glove, boot, head, kit, shoes, helmet, visor, cap, road_helmet])

# Previews: sat 0.5 m up (on an unseen seat) so the shins clear the floor.
for o in (rig, helmet, visor, cap, road_helmet):
    o.location.z += 0.5
cap.hide_render = True
kit.hide_render = shoes.hide_render = road_helmet.hide_render = True
cam = studio()
shoot(cam, os.path.join(OUT, "figure-q.png"), (-1.7, 1.5, -2.1), (0, 0.72, -0.12), 45)
shoot(cam, os.path.join(OUT, "figure-side.png"), (2.8, 0.9, -0.15), (0, 0.72, -0.15), 45)
helmet.hide_render = visor.hide_render = True
cap.hide_render = False
shoot(cam, os.path.join(OUT, "figure-cap.png"), (-0.55, 1.35, -0.75), (0, 1.22, 0), 60)
cap.hide_render = body.hide_render = boot.hide_render = True
kit.hide_render = shoes.hide_render = road_helmet.hide_render = False
shoot(cam, os.path.join(OUT, "figure-kit.png"), (-1.7, 1.5, -2.1), (0, 0.72, -0.12), 45)

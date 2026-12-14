"""World Drive ride-mode finish arch, built in headless Blender (bpy).

Run with Blender's Python module (pip install bpy, Python 3.13):
    python scripts/blender/finish-arch.py OUTDIR
then pack it for the game: node scripts/pack-ride-arch.mjs OUTDIR/finish-arch.glb
Writes OUTDIR/finish-arch.glb, OUTDIR/finish-arch.blend and preview renders.
Blender is Z up; the glTF exporter turns it to Y up. The arch spans the road along X,
riders pass through along Y; its feet stand at Z = 0.
"""
import math
import os
import sys

import bpy
import bmesh
from mathutils import Vector

OUT = sys.argv[-1] if len(sys.argv) > 1 else "."
os.makedirs(OUT, exist_ok=True)

SPAN = 10.0        # clear width between the pillars (m)
HEIGHT = 6.2       # to the top of the beam
PILLAR = 0.7       # pillar width
BEAM_H = 1.5       # beam height
BEAM_D = 0.7       # beam depth (along the road)
FONT = "/usr/share/fonts/opentype/inter/InterDisplay-Black.otf"

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def mat(name, color, rough=0.5, metal=0.0, emit=None, emit_strength=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if emit:
        b.inputs["Emission Color"].default_value = (*emit, 1)
        b.inputs["Emission Strength"].default_value = emit_strength
    return m


def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


NAVY = mat("navy", srgb("#14213d"), 0.45)
ORANGE = mat("orange", srgb("#ff7a1a"), 0.4)
WHITE = mat("white", srgb("#f4f4f2"), 0.35)
BLACK = mat("black", srgb("#111111"), 0.4)
STEEL = mat("steel", srgb("#9aa3ad"), 0.35, 0.8)
LAMP = mat("lamp", srgb("#fff3c4"), 0.3, emit=srgb("#fff3c4"), emit_strength=3.0)

parts = []


def box(name, size, loc, material, bevel=0.0, segs=2):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.active_object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    if bevel:
        mod = o.modifiers.new("bevel", "BEVEL")
        mod.width = bevel
        mod.segments = segs
        mod.limit_method = "ANGLE"
        bpy.ops.object.modifier_apply(modifier=mod.name)
    o.data.materials.append(material)
    parts.append(o)
    return o


def cyl(name, r, depth, loc, material, verts=16, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.data.materials.append(material)
    parts.append(o)
    return o


half = SPAN / 2 + PILLAR / 2
beam_z = HEIGHT - BEAM_H / 2

# --- pillars: navy columns on steel feet, orange bands ---
for side, sx in (("L", -half), ("R", half)):
    box(f"foot{side}", (PILLAR * 1.9, BEAM_D * 2.4, 0.25), (sx, 0, 0.125), STEEL, bevel=0.04)
    box(f"pillar{side}", (PILLAR, BEAM_D, HEIGHT - BEAM_H - 0.25), (sx, 0, 0.25 + (HEIGHT - BEAM_H - 0.25) / 2), NAVY, bevel=0.08, segs=3)
    for z in (1.0, 1.35):
        box(f"band{side}{z}", (PILLAR + 0.04, BEAM_D + 0.04, 0.16), (sx, 0, z), ORANGE, bevel=0.02)
    # a lamp facing each way, under the beam
    for sy in (-1, 1):
        cyl(f"lamp{side}{sy}", 0.16, 0.12, (sx, sy * (BEAM_D / 2 + 0.06), HEIGHT - BEAM_H - 0.45), LAMP, rot=(math.pi / 2, 0, 0))

# --- the beam ---
beam_w = SPAN + PILLAR * 2 + 0.6
box("beam", (beam_w, BEAM_D, BEAM_H), (0, 0, beam_z), NAVY, bevel=0.1, segs=3)

# checker bands top and bottom of each face: one strip of quads, alternate squares
CH = 0.13
cols = int((beam_w - 0.5) / CH)
x0 = -cols * CH / 2


def checker(z_mid, sy):
    bm = bmesh.new()
    y = sy * (BEAM_D / 2 + 0.006)
    for row in range(2):
        for c in range(cols):
            xa, xb = x0 + c * CH, x0 + (c + 1) * CH
            za = z_mid - CH + row * CH
            zb = za + CH
            vs = [bm.verts.new(v) for v in ((xa, y, za), (xb, y, za), (xb, y, zb), (xa, y, zb))]
            f = bm.faces.new(vs if sy < 0 else list(reversed(vs)))
            f.material_index = (c + row) % 2
    me = bpy.data.meshes.new("checker")
    bm.to_mesh(me)
    o = bpy.data.objects.new("checker", me)
    scene.collection.objects.link(o)
    me.materials.append(BLACK)
    me.materials.append(WHITE)
    parts.append(o)


for sy in (-1, 1):
    checker(beam_z + BEAM_H / 2 - 0.1 - CH, sy)
    checker(beam_z - BEAM_H / 2 + 0.1 + CH, sy)

# --- FINISH, raised letters on both faces ---
font = bpy.data.fonts.load(FONT)
for sy in (-1, 1):
    bpy.ops.object.text_add(location=(0, sy * (BEAM_D / 2 + 0.005), beam_z))
    t = bpy.context.active_object
    t.data.body = "FINISH"
    t.data.font = font
    t.data.size = 0.78
    t.data.extrude = 0.025
    t.data.resolution_u = 4
    t.data.align_x = "CENTER"
    t.data.align_y = "CENTER"
    t.data.space_character = 1.12
    t.rotation_euler = (math.pi / 2, 0, 0 if sy < 0 else math.pi)
    t.data.materials.append(WHITE)
    bpy.ops.object.convert(target="MESH")
    t = bpy.context.active_object
    # push its back face onto the beam
    t.location.y = sy * (BEAM_D / 2 + 0.025)
    parts.append(t)

    # orange chevrons either side of the word
    for dx in (-1, 1):
        for k in range(2):
            cx = dx * (3.35 + k * 0.45)
            bm = bmesh.new()
            w, h, th = 0.2, 0.3, 0.17
            pts = [(-w, h), (-w + th, h), (w + th - th, 0), (-w + th, -h), (-w, -h), (w - th, 0)]
            pts = [(p[0] if dx < 0 else -p[0], p[1]) for p in pts]
            vs = [bm.verts.new((cx + px, sy * (BEAM_D / 2 + 0.012), beam_z + pz)) for px, pz in pts]
            face = bm.faces.new(vs)
            if (face.normal.y > 0) != (sy > 0):
                face.normal_flip()
            me = bpy.data.meshes.new("chevron")
            bm.to_mesh(me)
            o = bpy.data.objects.new("chevron", me)
            scene.collection.objects.link(o)
            me.materials.append(ORANGE)
            parts.append(o)

# --- two pennant flags on top ---
for sx in (-half, half):
    cyl("pole", 0.04, 1.6, (sx, 0, HEIGHT + 0.8), STEEL, verts=8)
    bm = bmesh.new()
    vs = [bm.verts.new(v) for v in ((sx, 0, HEIGHT + 1.55), (sx + (0.9 if sx < 0 else -0.9), 0, HEIGHT + 1.3), (sx, 0, HEIGHT + 1.05))]
    bm.faces.new(vs)
    me = bpy.data.meshes.new("flag")
    bm.to_mesh(me)
    o = bpy.data.objects.new("flag", me)
    scene.collection.objects.link(o)
    me.materials.append(ORANGE)
    parts.append(o)

# --- the finish line painted across the road (a thin checker mat) ---
bm = bmesh.new()
L = 0.3
n = int(SPAN / L)
for c in range(n):
    for row in range(2):
        xa = -n * L / 2 + c * L
        ya = -L + row * L
        vs = [bm.verts.new(v) for v in ((xa, ya, 0.02), (xa + L, ya, 0.02), (xa + L, ya + L, 0.02), (xa, ya + L, 0.02))]
        f = bm.faces.new(vs)
        f.material_index = (c + row) % 2
me = bpy.data.meshes.new("line")
bm.to_mesh(me)
o = bpy.data.objects.new("finish-line", me)
scene.collection.objects.link(o)
me.materials.append(BLACK)
me.materials.append(WHITE)
line = o

# --- join into one mesh (one draw per material), smooth by angle ---
bpy.ops.object.select_all(action="DESELECT")
for p in parts:
    p.select_set(True)
bpy.context.view_layer.objects.active = parts[0]
bpy.ops.object.join()
arch = bpy.context.active_object
arch.name = "finish-arch"
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
bpy.ops.object.shade_auto_smooth(angle=math.radians(35))
for m in list(arch.modifiers):
    bpy.ops.object.modifier_apply(modifier=m.name)

# merge duplicated material slots
arch.data.validate()
tris = sum(len(p.vertices) - 2 for p in arch.data.polygons)
print("ARCH_TRIS", tris, "LINE_TRIS", len(line.data.polygons) * 2)

# --- export the arch (and line) as GLB ---
bpy.ops.object.select_all(action="DESELECT")
arch.select_set(True)
line.select_set(True)
bpy.ops.export_scene.gltf(
    filepath=os.path.join(OUT, "finish-arch.glb"),
    export_format="GLB",
    use_selection=True,
    export_apply=True,
    export_yup=True,
    export_draco_mesh_compression_enable=False,
)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "finish-arch.blend"))

# --- preview renders: road, sky, sun ---
bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, 0))
ground = bpy.context.active_object
ground.data.materials.append(mat("grass", srgb("#5f7a45"), 0.9))
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 0.005))
road = bpy.context.active_object
road.scale = (SPAN - 1, 200, 1)
road.data.materials.append(mat("asphalt", srgb("#3a3b3e"), 0.85))

world = bpy.data.worlds.new("sky")
scene.world = world
world.use_nodes = True
nt = world.node_tree
sky = nt.nodes.new("ShaderNodeTexSky")
try:
    sky.sky_type = "MULTIPLE_SCATTERING"
except TypeError:
    sky.sky_type = "NISHITA"
sky.sun_elevation = math.radians(38)
sky.sun_rotation = math.radians(210)
nt.links.new(sky.outputs[0], nt.nodes["Background"].inputs[0])
nt.nodes["Background"].inputs[1].default_value = 0.12

bpy.ops.object.light_add(type="SUN", rotation=(math.radians(52), 0, math.radians(210)))
bpy.context.active_object.data.energy = 2.2
bpy.context.active_object.data.angle = math.radians(1.5)

scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = 48
scene.cycles.use_denoising = True
scene.render.resolution_x = 1280
scene.render.resolution_y = 800
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"

cam_data = bpy.data.cameras.new("cam")
cam = bpy.data.objects.new("cam", cam_data)
scene.collection.objects.link(cam)
scene.camera = cam


def shoot(name, loc, target, lens=35):
    cam.location = loc
    d = Vector(target) - Vector(loc)
    cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    cam_data.lens = lens
    scene.render.filepath = os.path.join(OUT, name)
    bpy.ops.render.render(write_still=True)
    print("RENDERED", name)


shoot("preview-rider-view.png", (1.2, -22, 1.6), (0, 0, 3.2), 32)
shoot("preview-three-quarter.png", (-13, -14, 3.5), (0, 0, 3.4), 30)
shoot("preview-close.png", (3.5, -6.5, 2.2), (-1.2, 0, 5.4), 28)

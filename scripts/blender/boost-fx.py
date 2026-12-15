"""The Garage's boost effects, made in Blender: the booster's flame and the pictures its smoke and
fire are drawn with (src/drive-fx-art.js puts them in place of the ones drawn in code).

    ~/bl/bin/python scripts/blender/boost-fx.py OUT

writes, in OUT:
  flame-noise.png  licks of flame, baked off a torus so the picture tiles both ways (it scrolls
                   down the flame as it burns)
  smoke-*.png      four puffs of smoke, a lit volume rendered in Cycles (white: the game tints them)
  fire-*.png       four tongues of fire, a glowing volume (white: the game cools them through its
                   fire's colours)
  fx-flame.glb     the flame: an outer plume and a white-hot core, each a fluted, twisting shell with
                   a bulb at the nozzle and a long taper, its brightness fading down its length in its
                   vertices' colour, mapped with flame-noise.png. Its nozzle is at the origin and it
                   points back (+z in the game), 1 m long (the core 0.62 m), as the code's cones were.

scripts/pack-boost-fx.py then makes the atlases and scripts/pack-ride-art.mjs packs the GLB.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
import lib  # noqa: E402
import bpy  # noqa: E402
import bmesh  # noqa: E402
from mathutils import Vector  # noqa: E402

OUT = sys.argv[-1]
os.makedirs(OUT, exist_ok=True)


def cycles(size, samples):
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.device = "CPU"
    s.cycles.samples = samples
    s.cycles.use_denoising = samples > 1
    s.render.resolution_x = s.render.resolution_y = size
    s.render.film_transparent = True
    s.render.image_settings.file_format = "PNG"
    s.render.image_settings.color_mode = "RGBA"
    s.view_settings.view_transform = "Standard"
    return s


def nodes_of(m):
    m.use_nodes = True
    t = m.node_tree
    for n in list(t.nodes):
        t.nodes.remove(n)
    return t


# --- the flame's licks: noise baked onto a torus, so it tiles round the flame and down it ---

def bake_noise(path, size=256):
    lib.reset()
    cycles(size, 1)
    R, r = 1.0, 0.42
    U, V = 96, 48
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    grid = []
    for i in range(U + 1):
        row = []
        for j in range(V + 1):
            a, b = i / U * math.tau, j / V * math.tau
            row.append(bm.verts.new(((R + r * math.cos(b)) * math.cos(a), (R + r * math.cos(b)) * math.sin(a), r * math.sin(b))))
        grid.append(row)
    for i in range(U):
        for j in range(V):
            f = bm.faces.new((grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]))
            # u: round the ring (round the flame); v: round the tube (down the flame), the shorter
            # way round, so the noise's blobs come out drawn out down the flame.
            for loop, (ii, jj) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))):
                loop[uv].uv = (ii / U, jj / V)
    me = bpy.data.meshes.new("torus")
    bm.to_mesh(me)
    o = lib.link(bpy.data.objects.new("torus", me))
    o.scale = (1, 1, 1)
    m = bpy.data.materials.new("noise")
    t = nodes_of(m)
    coord = t.nodes.new("ShaderNodeTexCoord")
    # Stretched along the ring's axis less than round it: long licks.
    mapping = t.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (1.3, 1.3, 2.4)
    noise = t.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 1.7
    noise.inputs["Detail"].default_value = 4
    noise.inputs["Roughness"].default_value = 0.55
    noise.inputs["Distortion"].default_value = 1.2
    ramp = t.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.4
    ramp.color_ramp.elements[0].color = (0.05, 0.05, 0.05, 1)
    ramp.color_ramp.elements[1].position = 0.66
    ramp.color_ramp.elements[1].color = (1, 1, 1, 1)
    emit = t.nodes.new("ShaderNodeEmission")
    out = t.nodes.new("ShaderNodeOutputMaterial")
    t.links.new(coord.outputs["Object"], mapping.inputs["Vector"])
    t.links.new(mapping.outputs["Vector"], noise.inputs["Vector"])
    t.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    t.links.new(ramp.outputs["Color"], emit.inputs["Color"])
    t.links.new(emit.outputs["Emission"], out.inputs["Surface"])
    image = bpy.data.images.new("flame-noise", size, size, alpha=False)
    tex = t.nodes.new("ShaderNodeTexImage")
    tex.image = image
    t.nodes.active = tex
    o.data.materials.append(m)
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.context.scene.cycles.bake_type = "EMIT"
    bpy.ops.object.bake(type="EMIT", margin=0)
    image.filepath_raw = path
    image.file_format = "PNG"
    image.save()
    print("BAKED", path)


# --- puffs: a ball of noisy volume, rendered from the front ---

def puff_scene(seed, fire):
    lib.reset()
    s = cycles(160, 128)
    s.cycles.volume_step_rate = 0.5
    bpy.ops.mesh.primitive_cube_add(size=2.4)
    o = bpy.context.active_object
    m = bpy.data.materials.new("puff")
    t = nodes_of(m)
    coord = t.nodes.new("ShaderNodeTexCoord")
    # A ball, fading out to its edge, eaten into by noise.
    length = t.nodes.new("ShaderNodeVectorMath")
    length.operation = "LENGTH"
    edge = t.nodes.new("ShaderNodeMapRange")
    edge.inputs["From Min"].default_value = 0.1 if not fire else 0.05
    edge.inputs["From Max"].default_value = 1.0
    edge.inputs["To Min"].default_value = 1
    edge.inputs["To Max"].default_value = 0
    noise = t.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 1.1 if not fire else 1.5
    noise.inputs["Detail"].default_value = 5
    noise.inputs["Roughness"].default_value = 0.58
    noise.inputs["Distortion"].default_value = 0.6 if not fire else 1.4
    offset = t.nodes.new("ShaderNodeVectorMath")
    offset.operation = "ADD"
    offset.inputs[1].default_value = (seed * 7.31, seed * 3.17, seed * 5.53)
    mix = t.nodes.new("ShaderNodeMath")
    mix.operation = "MULTIPLY"
    sharpen = t.nodes.new("ShaderNodeMapRange")
    sharpen.inputs["From Min"].default_value = 0.26 if not fire else 0.24
    sharpen.inputs["From Max"].default_value = 0.42 if not fire else 0.5
    out = t.nodes.new("ShaderNodeOutputMaterial")
    t.links.new(coord.outputs["Object"], length.inputs[0])
    t.links.new(length.outputs["Value"], edge.inputs["Value"])
    t.links.new(coord.outputs["Object"], offset.inputs[0])
    t.links.new(offset.outputs["Vector"], noise.inputs["Vector"])
    t.links.new(noise.outputs["Fac"], mix.inputs[0])
    t.links.new(edge.outputs["Result"], mix.inputs[1])
    t.links.new(mix.outputs["Value"], sharpen.inputs["Value"])
    volume = t.nodes.new("ShaderNodeVolumePrincipled")
    if fire:
        # Glowing, barely dense at all: its brightness is the picture.
        volume.inputs["Color"].default_value = (1, 1, 1, 1)
        volume.inputs["Emission Color"].default_value = (1, 1, 1, 1)
        scale = t.nodes.new("ShaderNodeMath")
        scale.operation = "MULTIPLY"
        scale.inputs[1].default_value = 9.0
        t.links.new(sharpen.outputs["Result"], scale.inputs[0])
        t.links.new(scale.outputs["Value"], volume.inputs["Emission Strength"])
        dens = t.nodes.new("ShaderNodeMath")
        dens.operation = "MULTIPLY"
        dens.inputs[1].default_value = 1.5
        t.links.new(sharpen.outputs["Result"], dens.inputs[0])
        t.links.new(dens.outputs["Value"], volume.inputs["Density"])
    else:
        volume.inputs["Color"].default_value = (1, 1, 1, 1)
        dens = t.nodes.new("ShaderNodeMath")
        dens.operation = "MULTIPLY"
        dens.inputs[1].default_value = 9.0
        t.links.new(sharpen.outputs["Result"], dens.inputs[0])
        t.links.new(dens.outputs["Value"], volume.inputs["Density"])
    t.links.new(volume.outputs["Volume"], out.inputs["Volume"])
    o.data.materials.append(m)
    o.rotation_euler = (random.random() * 6, random.random() * 6, random.random() * 6)
    world = bpy.data.worlds.new("sky")
    s.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (1, 1, 1, 1)
    bg.inputs[1].default_value = 0.0 if fire else 0.9
    if not fire:
        # Lit from above and a little behind the viewer: a bright top, a shaded underside.
        bpy.ops.object.light_add(type="SUN", rotation=(math.radians(-35), math.radians(25), 0))
        bpy.context.active_object.data.energy = 5.0
    bpy.ops.object.camera_add(location=(0, -6, 0), rotation=(math.radians(90), 0, 0))
    cam = bpy.context.active_object
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = 1.75
    s.camera = cam
    return s


def render_puffs(kind, count):
    for i in range(count):
        random.seed(i * 11 + (5 if kind == "fire" else 0))
        s = puff_scene(i + (10 if kind == "fire" else 0), kind == "fire")
        s.render.filepath = os.path.join(OUT, f"{kind}-{i}.png")
        bpy.ops.render.render(write_still=True)
        print("RENDERED", s.render.filepath)


# --- the flame: a shell turned round its length, its radius a bulb, a neck and a taper ---

def shell(name, length, radius, flutes, twist, rings=28, sides=28, fade=1.3, bulb=0.16, neck=0.62):
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    colour = bm.loops.layers.color.new("Color")
    grid = []
    shade = []
    for i in range(rings + 1):
        t = i / rings
        # Swelling out of the nozzle to a bulb, then drawing in to a point.
        swell = neck + (1 - neck) * math.sin(min(t / bulb, 1) * math.pi / 2)
        taper = (1 - t) ** 0.85
        r = radius * swell * taper
        row = []
        for j in range(sides + 1):
            a = j / sides * math.tau + twist * t
            # Fluted: tongues licking out more the further down it goes.
            lobe = 1 + 0.13 * t * math.sin(flutes * a) + 0.05 * math.sin(flutes * 2 * a + 1.7)
            p = lib.g(r * lobe * math.cos(a), r * lobe * math.sin(a), length * t)
            row.append(bm.verts.new(p))
        grid.append(row)
        # Brightest at the nozzle, gone by the tip.
        # (Faint where it leaves the nozzle, so its open end never shows as a rim.)
        shade.append(max(0.0, (1 - t) ** fade) * (0.15 + 0.85 * math.sin(min(t / 0.12, 1) * math.pi / 2)))
    for i in range(rings):
        for j in range(sides):
            corners = ((i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j))
            f = bm.faces.new([grid[a][b] for a, b in corners])
            for loop, (a, b) in zip(f.loops, corners):
                loop[uv].uv = (b / sides, 1 - a / rings)
                c = shade[a]
                loop[colour] = (c, c, c, 1)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    for p in me.polygons:
        p.use_smooth = True
    o = lib.link(bpy.data.objects.new(name, me))
    return o


def build_flame(noise_path, out_path):
    lib.reset()
    image = bpy.data.images.load(noise_path)
    m = bpy.data.materials.new("flame")
    t = nodes_of(m)
    tex = t.nodes.new("ShaderNodeTexImage")
    tex.image = image
    bsdf = t.nodes.new("ShaderNodeBsdfPrincipled")
    out = t.nodes.new("ShaderNodeOutputMaterial")
    t.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    t.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    outer = shell("flame-outer", 1.0, 0.5, flutes=5, twist=1.1, fade=1.25)
    core = shell("flame-core", 0.62, 0.3, flutes=4, twist=-0.8, fade=1.6, bulb=0.22, neck=0.75)
    for o in (outer, core):
        o.data.materials.append(m)
        # The colour layer the exporter writes.
        o.data.color_attributes.active_color = o.data.color_attributes["Color"]
    lib.export(out_path, [outer, core])


if __name__ == "__main__":
    noise = os.path.join(OUT, "flame-noise.png")
    bake_noise(noise)
    render_puffs("smoke", 4)
    render_puffs("fire", 4)
    build_flame(noise, os.path.join(OUT, "fx-flame.glb"))

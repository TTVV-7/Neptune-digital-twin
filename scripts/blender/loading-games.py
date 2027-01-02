"""The pictures City Drive's loading games are drawn with (drive/public/warmup/*.webp), from City Drive's
own cars, street things and walls, lit and drawn by Cycles.

    node scripts/unpack-loading-art.mjs IN
    python scripts/blender/loading-games.py IN SHOTS [name ...]     (one PNG a picture)
    python scripts/pack-loading-art.py SHOTS                        (the sheets, and their list)

Things that take a colour in the game (cars, balloons) are drawn twice, in white paint (NAME.png) and in
black (NAME~.png): what's between the two is how much of the colour shows, so the shine stays white.
"""
import json
import math
import os
import random
import sys

import bpy
import bmesh
from mathutils import Vector

IN, OUT, ONLY = sys.argv[1], sys.argv[2], sys.argv[3:]
HERE = os.path.dirname(os.path.abspath(__file__))
PUBLIC = os.path.join(HERE, "..", "..", "drive", "public")
os.makedirs(OUT, exist_ok=True)
FLEET = json.load(open(os.path.join(IN, "fleet.json")))


def lin(h):
    c = [((h >> s) & 255) / 255 for s in (16, 8, 0)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c)


def fresh(samples=48, sun=3.2, sky=1.0, sun_at=(-0.55, 0.45, 1.0), soft=0.25):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.device = "CPU"
    s.cycles.samples = samples
    s.cycles.use_denoising = True
    s.render.film_transparent = True
    s.render.image_settings.file_format = "PNG"
    s.render.image_settings.color_mode = "RGBA"
    for v in ("Khronos PBR Neutral", "Standard"):
        try:
            s.view_settings.view_transform = v
            break
        except TypeError:
            pass
    # The sky: blue above, warm and bright at its edge, dark below.
    w = bpy.data.worlds.new("sky")
    s.world = w
    w.use_nodes = True
    t = w.node_tree
    bg = t.nodes["Background"]
    bg.inputs["Strength"].default_value = sky
    co, sep = t.nodes.new("ShaderNodeTexCoord"), t.nodes.new("ShaderNodeSeparateXYZ")
    ramp = t.nodes.new("ShaderNodeValToRGB")
    mr = t.nodes.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = -1
    t.links.new(co.outputs["Generated"], sep.inputs[0])
    t.links.new(sep.outputs["Z"], mr.inputs["Value"])
    t.links.new(mr.outputs[0], ramp.inputs[0])
    t.links.new(ramp.outputs[0], bg.inputs[0])
    e = ramp.color_ramp.elements
    e[0].position, e[0].color = 0.36, (0.16, 0.15, 0.15, 1)
    e[1].position, e[1].color = 1.0, (0.35, 0.55, 0.95, 1)
    for at, c in ((0.5, (1.0, 0.8, 0.62, 1)), (0.6, (0.95, 0.95, 1.0, 1)), (0.75, (0.6, 0.75, 1.0, 1))):
        e.new(at).color = c
    l = bpy.data.lights.new("sun", "SUN")
    l.energy, l.angle, l.color = sun, soft, (1, 0.93, 0.82)
    o = bpy.data.objects.new("sun", l)
    o.rotation_euler = Vector(sun_at).to_track_quat("Z", "Y").to_euler()
    s.collection.objects.link(o)


def mat(name, colour=(0.5, 0.5, 0.5), rough=0.5, metal=0.0, coat=0.0, emit=None, strength=1.0, glass=False):
    if isinstance(colour, int):
        colour = lin(colour)
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*colour, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = 0.06
    if emit is not None:
        b.inputs["Emission Color"].default_value = (*(lin(emit) if isinstance(emit, int) else emit), 1)
        b.inputs["Emission Strength"].default_value = strength
    return m


def add(mesh_or_obj, material=None, at=(0, 0, 0), turn=(0, 0, 0), smooth=False):
    o = mesh_or_obj
    o.location, o.rotation_euler = at, turn
    if material is not None:
        o.data.materials.clear()
        o.data.materials.append(material)
    if smooth:
        for p in o.data.polygons:
            p.use_smooth = True
    return o


def last():
    return bpy.context.view_layer.objects.active


def box(w, d, h, material, at=(0, 0, 0), bevel=0.0, turn=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1)
    o = last()
    for v in o.data.vertices:
        v.co = (v.co.x * w, v.co.y * d, v.co.z * h)
    if bevel:
        m = o.modifiers.new("b", "BEVEL")
        m.width, m.segments = bevel, 4
    return add(o, material, at, turn)


def tube(r, depth, material, at=(0, 0, 0), turn=(0, 0, 0), sides=64, r2=None, bevel=0.0):
    bpy.ops.mesh.primitive_cone_add(vertices=sides, radius1=r, radius2=r if r2 is None else r2, depth=depth)
    o = last()
    if bevel:
        m = o.modifiers.new("b", "BEVEL")
        m.width, m.segments, m.limit_method = bevel, 4, "ANGLE"
    o = add(o, material, at, turn, smooth=True)
    o.data.set_sharp_from_angle(angle=0.7)
    return o


def ball(r, material, at=(0, 0, 0), squash=(1, 1, 1), sides=64):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=sides, ring_count=sides // 2, radius=r)
    o = last()
    o.scale = squash
    return add(o, material, at, smooth=True)


def ring(r, thick, material, at=(0, 0, 0), turn=(0, 0, 0), squash=(1, 1, 1)):
    bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=thick, major_segments=256, minor_segments=96)
    o = last()
    o.scale = squash
    return add(o, material, at, turn, smooth=True)


def camera(eye, look, across, px, tall=None):
    """An orthographic camera `across` metres wide, `px` by `tall` pixels."""
    s = bpy.context.scene
    tall = tall or px
    c = bpy.data.cameras.new("c")
    c.type = "ORTHO"
    c.ortho_scale = across * max(1, tall / px)
    c.clip_end = 2000
    o = bpy.data.objects.new("c", c)
    s.collection.objects.link(o)
    o.location = eye
    way = Vector(eye) - Vector(look)
    o.rotation_euler = way.to_track_quat("Z", "Y").to_euler() if abs(way.x) + abs(way.y) > 1e-4 else (0, 0, 0)
    s.camera = o
    s.render.resolution_x, s.render.resolution_y = int(px), int(tall)


def shot(name):
    bpy.context.scene.render.filepath = os.path.join(OUT, name + ".png")
    bpy.ops.render.render(write_still=True)
    print("SHOT", name, flush=True)


SHOTS = {}


def picture(name, **made):
    def keep(fn):
        SHOTS[name] = lambda: fn(**made)
        return fn
    return keep


# --- cars ---

def skin():
    im = bpy.data.images.load(os.path.join(PUBLIC, "cities/kit/traffic.webp"), check_existing=True)
    im.alpha_mode = "CHANNEL_PACKED"
    return im


def car(kind, paint):
    """One of City Drive's fleet, its front along +x, its wheels on z = 0."""
    f = FLEET[kind]
    me = bpy.data.meshes.new(kind)
    p, n = f["p"], len(f["p"]) // 3
    me.from_pydata([(p[i * 3 + 2], p[i * 3], p[i * 3 + 1]) for i in range(n)], [], [f["i"][k:k + 3] for k in range(0, len(f["i"]), 3)])
    uv = me.uv_layers.new(name="uv")
    for l in me.loops:
        uv.data[l.index].uv = (f["uv"][l.vertex_index * 2], 1 - f["uv"][l.vertex_index * 2 + 1])
    for part in range(5):
        m = mat(f"part{part}", rough=0.45)
        t = m.node_tree
        b = t.nodes["Principled BSDF"]
        me.materials.append(m)
        if part == 3:
            b.inputs["Base Color"].default_value = (0.01, 0.014, 0.018, 1)
            b.inputs["Roughness"].default_value = 0.04
            continue
        tex = t.nodes.new("ShaderNodeTexImage")
        tex.image = skin()
        if part == 1:
            mix = t.nodes.new("ShaderNodeMix")
            mix.data_type, mix.blend_type = "RGBA", "MULTIPLY"
            t.links.new(tex.outputs["Alpha"], mix.inputs["Factor"])
            t.links.new(tex.outputs["Color"], mix.inputs[6])
            mix.inputs[7].default_value = (*paint, 1)
            t.links.new(mix.outputs[2], b.inputs["Base Color"])
            b.inputs["Roughness"].default_value = 0.32
            b.inputs["Coat Weight"].default_value = 0.8
            b.inputs["Coat Roughness"].default_value = 0.05
        else:
            t.links.new(tex.outputs["Color"], b.inputs["Base Color"])
        if part == 4:
            b.inputs["Roughness"].default_value = 0.12
            t.links.new(tex.outputs["Color"], b.inputs["Emission Color"])
            b.inputs["Emission Strength"].default_value = 0.35
    for poly, k in zip(me.polygons, range(0, len(f["i"]), 3)):
        poly.material_index = round(f["part"][f["i"][k]])
    me.normals_split_custom_set_from_vertices([Vector((f["n"][i * 3 + 2], f["n"][i * 3], f["n"][i * 3 + 1])).normalized() for i in range(n)])
    o = bpy.data.objects.new(kind, me)
    bpy.context.scene.collection.objects.link(o)
    lo, hi = [min(v.co[a] for v in me.vertices) for a in range(3)], [max(v.co[a] for v in me.vertices) for a in range(3)]
    o.location = (-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2])
    return o, [hi[a] - lo[a] for a in range(3)]


PAINTED = ["compact", "coupe", "hatchback", "minivan", "pickup", "sedan", "sport", "wagon"]


def car_shot(kind, view):
    for tail, paint in (("", (1, 1, 1)), ("~", (0, 0, 0))) if kind in PAINTED else (("", (1, 1, 1)),):
        fresh(48, sun_at=(-0.5, 0.6, 1.1) if view == "top" else (0.5, -0.8, 1.0))
        o, (long, wide, tall) = car(kind, paint)
        if view == "top":
            camera((0, 0, 30), (0, 0, 0), long * 1.02, 288 * max(1, long / 7), 288 * max(1, long / 7) * wide / long)
        else:
            camera((0, -30, tall / 2 + 2.2), (0, 0, tall / 2), long * 1.02, 400, 400 * (tall * 1.06) / (long * 1.02))
        shot(f"{view}-{kind}{tail}")


for k in PAINTED + ["taxi", "police", "postvan", "citybus", "ambulance", "garbage"]:
    SHOTS[f"top-{k}"] = lambda k=k: car_shot(k, "top")
SHOTS["side-sport"] = lambda: car_shot("sport", "side")


# --- things in the air, each round its middle and about 2 across ---

def front(px=224, across=2.06, samples=64, **kw):
    fresh(samples, sun_at=kw.pop("sun_at", (-0.45, -1.0, 0.9)), **kw)
    camera((0, -20, 0), (0, 0, 0), across, px)


@picture("ball")
def _():
    front(sun=2.4)
    o = ball(1, None, sides=96)
    o.data.materials.clear()
    for c in (0xff3d3d, 0xffffff, 0xffc800, 0xffffff, 0x2490ff, 0xffffff):
        o.data.materials.append(mat("v", c, rough=0.28, coat=0.6))
    for p in o.data.polygons:
        c = p.center
        p.material_index = int((math.atan2(c.y, c.x) + math.pi) / (math.pi / 3)) % 6
    o.rotation_euler = (math.radians(66), 0, 0)
    for side in (1, -1):
        d = Vector((0, -math.sin(math.radians(66)), math.cos(math.radians(66)))) * side
        tube(0.17, 0.03, mat("cap", 0xffffff, 0.3, coat=0.5), at=d * 0.995, turn=(math.radians(66), 0, 0), bevel=0.01)


def tyre(rim):
    rubber = mat("rubber", 0x17181a, 0.72)
    o = ring(0.76, 0.24, rubber, turn=(math.pi / 2, 0, 0), squash=(1, 1, 1.35))
    for i in range(44):
        a = i * math.tau / 44
        box(0.05, 0.5, 0.09, rubber, at=(math.cos(a) * 0.97, 0, math.sin(a) * 0.97), turn=(0, -a, 0), bevel=0.01)
    for r in (0.64, 0.86):
        ring(r, 0.012, mat("line", 0x2c2e31, 0.6), at=(0, -0.3, 0), turn=(math.pi / 2, 0, 0))
    wheel(rim, 0.58)


def wheel(r_, size, spokes=5):
    alloy = mat("alloy", 0xd5dade, 0.24, metal=1.0)
    dark = mat("dark", 0x15171a, 0.5, metal=0.4)
    tube(size, 0.1, dark, at=(0, 0.02, 0), turn=(math.pi / 2, 0, 0))
    tube(size * 0.66, 0.05, mat("disc", 0x8a8f94, 0.3, metal=1.0), at=(0, -0.05, 0), turn=(math.pi / 2, 0, 0))
    ring(size * 0.97, 0.05, alloy, at=(0, -0.2, 0), turn=(math.pi / 2, 0, 0))
    for i in range(spokes):
        for off in (-0.13, 0.13):
            a = i * math.tau / spokes + off + math.pi / 2
            mid = size * 0.52
            box(size * 0.92, 0.09, size * 0.11, alloy, at=(math.cos(a) * mid, -0.18, math.sin(a) * mid), turn=(0, -a - off * 0.7, 0), bevel=0.02)
    tube(size * 0.2, 0.16, alloy, at=(0, -0.2, 0), turn=(math.pi / 2, 0, 0), bevel=0.03)
    tube(size * 0.11, 0.03, mat("badge", 0xffc800, 0.25, coat=0.6), at=(0, -0.285, 0), turn=(math.pi / 2, 0, 0), bevel=0.01)


@picture("tyre")
def _():
    front(sun=3.6)
    tyre(None)


@picture("hubcap")
def _():
    front(sun=3.4)
    wheel(None, 0.94, 7)


@picture("donut")
def _():
    front(sun=2.6)
    rnd = random.Random(4)
    dough = mat("dough", 0xd08a3c, 0.62)
    ring(0.64, 0.335, dough, turn=(math.pi / 2, 0, 0), squash=(1, 1, 0.95))
    ice = ring(0.64, 0.335, mat("ice", 0xff5fa8, 0.2, coat=0.8), at=(0, -0.05, 0), turn=(math.pi / 2, 0, 0), squash=(1, 1, 0.98))
    bm = bmesh.new()
    bm.from_mesh(ice.data)
    drop = []
    for f in bm.faces:
        c = f.calc_center_median()
        a, r = math.atan2(c.y, c.x), math.hypot(c.x, c.y)
        wave = 0.045 * math.sin(a * 7) + 0.03 * math.sin(a * 11 + 1)
        if c.z < 0.1 + (wave if r > 0.64 else -wave) * 1.6:
            drop.append(f)
    bmesh.ops.delete(bm, geom=drop, context="FACES")
    bm.to_mesh(ice.data)
    m = ice.modifiers.new("s", "SOLIDIFY")
    m.thickness, m.offset = 0.07, 1
    for i in range(46):
        a, r = rnd.random() * math.tau, 0.64 + rnd.uniform(-0.2, 0.2)
        up = math.sqrt(max(0.0, 0.335 ** 2 - (r - 0.64) ** 2)) * 0.98 + 0.13
        c = rnd.choice((0xffffff, 0xffd60a, 0x3aa0ff, 0x52d273, 0xff7a1a))
        tube(0.022, 0.12, mat("s", c, 0.3), at=(math.cos(a) * r, -up, math.sin(a) * r), turn=(rnd.uniform(-0.3, 0.3), rnd.random() * 6.3, 0), sides=12, bevel=0.01)


def kit(name, turn=0.0):
    """A model of the street kit, standing on z = 0 round the middle; returns its size."""
    had = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(IN, name + ".glb"))
    new = [o for o in bpy.data.objects if o not in had]
    root = bpy.data.objects.new("root", None)
    bpy.context.scene.collection.objects.link(root)
    for o in new:
        if o.parent is None:
            o.parent = root
    root.rotation_euler = (0, 0, turn)
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ v.co for o in new if o.type == "MESH" for v in o.data.vertices]
    lo, hi = [min(p[a] for p in pts) for a in range(3)], [max(p[a] for p in pts) for a in range(3)]
    root.location = (-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2])
    bpy.context.view_layer.update()
    return root, [hi[a] - lo[a] for a in range(3)]


@picture("cone")
def _():
    front(sun=3.0)
    _, (w, d, h) = kit("cone")
    root = bpy.data.objects["root"]
    s = 1.9 / h
    root.scale = (s, s, s)
    root.location = (root.location.x * s, root.location.y * s, -0.96 + root.location.z * s)


def balloon(paint):
    front(px=224, across=2.3, sun=2.6)
    m = mat("rubber", paint, rough=0.16, coat=0.9)
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Subsurface Weight"].default_value = 0.0
    o = ball(1, m, at=(0, 0, 0.03), sides=96)
    for v in o.data.vertices:
        z = v.co.z
        k = 0.86 * (1 - 0.16 * max(0, -z) ** 1.6)
        v.co = (v.co.x * k, v.co.y * k, z * 1.08)
    tube(0.11, 0.1, m, at=(0, 0, -1.07), r2=0.03)
    ring(0.085, 0.025, m, at=(0, 0, -1.115))


SHOTS["balloon"] = lambda: (balloon((1, 1, 1)), shot("balloon"), balloon((0, 0, 0)), shot("balloon~"))


# --- the traffic lights: a box of four (each lamp 1 across its radius, 1.2 from the middle both ways) ---

COLOURS = [0xff2a1c, 0xffc400, 0x10d050, 0x1f8bff]


def signal(lit):
    fresh(40, sun=1.8, sky=0.5, sun_at=(-0.4, -1.0, 1.3))
    camera((0, -30, 7), (0, 0, 0), 5.3, 640)
    body = mat("body", 0x1b1e21, 0.42, coat=0.35)
    yellow = mat("yellow", 0xe8a800, 0.4, coat=0.5)
    box(5.1, 0.35, 5.1, yellow, at=(0, 0.45, 0), bevel=0.5)
    box(4.86, 0.6, 4.86, body, at=(0, 0.25, 0), bevel=0.28)
    for x in (-2.1, 2.1):
        for z in (-2.1, 2.1):
            tube(0.09, 0.06, mat("bolt", 0x9aa0a6, 0.3, metal=1.0), at=(x, -0.07, z), turn=(math.pi / 2, 0, 0), sides=6)
    for i in range(4):
        x, z = (1.2 if i % 2 else -1.2), (-1.2 if i > 1 else 1.2)
        c, on = lin(COLOURS[i]), i == lit
        lens = mat("lens", tuple(v * 0.4 + 0.012 for v in c), 0.12, coat=1.0, emit=c if on else tuple(v * 0.05 for v in c), strength=1.15 if on else 1.0)
        # Ribbed, as a signal's glass is.
        t = lens.node_tree
        wave, bump, co = t.nodes.new("ShaderNodeTexVoronoi"), t.nodes.new("ShaderNodeBump"), t.nodes.new("ShaderNodeTexCoord")
        wave.inputs["Scale"].default_value = 9
        bump.inputs["Strength"].default_value = 0.35
        t.links.new(co.outputs["Object"], wave.inputs["Vector"])
        t.links.new(wave.outputs["Distance"], bump.inputs["Height"])
        t.links.new(bump.outputs[0], t.nodes["Principled BSDF"].inputs["Normal"])
        ball(1, lens, at=(x, 0.1, z), squash=(0.94, 0.42, 0.94))
        ring(0.98, 0.06, body, at=(x, -0.06, z), turn=(math.pi / 2, 0, 0))
        # The hood over it.
        bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=1.03, depth=0.8, end_fill_type="NOTHING")
        h = last()
        bm = bmesh.new()
        bm.from_mesh(h.data)
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().y < 0.25], context="FACES")
        bm.to_mesh(h.data)
        sol = h.modifiers.new("s", "SOLIDIFY")
        sol.thickness = 0.05
        add(h, body, at=(x, -0.42, z), turn=(math.pi / 2, 0, 0), smooth=True)


SHOTS["signal"] = lambda: (signal(-1), shot("signal"))
for k in range(4):
    SHOTS[f"signal-{k}"] = lambda k=k: (signal(k), shot(f"signal-{k}"))


# --- walls: City Drive's own, a tile of each ---

def wall(style, tile, of=4, rough=0.55, lit=0.0):
    """One storey's piece of a wall (kit/walls), glossy where its windows are; lit: how bright they shine."""
    name = f"{style}-{tile}"
    m = mat(name, rough=rough)
    t = m.node_tree
    b = t.nodes["Principled BSDF"]
    im = bpy.data.images.load(os.path.join(PUBLIC, f"cities/kit/walls/{style}.webp"), check_existing=True)
    co = t.nodes.new("ShaderNodeUVMap")

    def look(row):
        sep, join = t.nodes.new("ShaderNodeSeparateXYZ"), t.nodes.new("ShaderNodeCombineXYZ")
        t.links.new(co.outputs[0], sep.inputs[0])
        for axis, scale, off in (("X", 1 / of, tile / of), ("Y", 1 / 3, (2 - row) / 3)):
            fr, mul = t.nodes.new("ShaderNodeMath"), t.nodes.new("ShaderNodeMath")
            fr.operation, mul.operation = "FRACT", "MULTIPLY_ADD"
            t.links.new(sep.outputs[axis], fr.inputs[0])
            t.links.new(fr.outputs[0], mul.inputs[0])
            mul.inputs[1].default_value, mul.inputs[2].default_value = scale * 0.998, off + scale * 0.001
            t.links.new(mul.outputs[0], join.inputs[axis])
        n = t.nodes.new("ShaderNodeTexImage")
        n.image, n.extension = im, "EXTEND"
        t.links.new(join.outputs[0], n.inputs[0])
        return n

    face, glass = look(0), look(1)
    t.links.new(face.outputs[0], b.inputs["Base Color"])
    r = t.nodes.new("ShaderNodeMapRange")
    r.inputs["To Min"].default_value, r.inputs["To Max"].default_value = rough, 0.06
    t.links.new(glass.outputs[0], r.inputs["Value"])
    t.links.new(r.outputs[0], b.inputs["Roughness"])
    if lit:
        # Some rooms have their lights on.
        rnd, fl, mul = t.nodes.new("ShaderNodeTexWhiteNoise"), t.nodes.new("ShaderNodeVectorMath"), t.nodes.new("ShaderNodeMath")
        fl.operation = "FLOOR"
        rnd.noise_dimensions = "2D"
        t.links.new(co.outputs[0], fl.inputs[0])
        t.links.new(fl.outputs[0], rnd.inputs[0])
        gt = t.nodes.new("ShaderNodeMath")
        gt.operation = "GREATER_THAN"
        gt.inputs[1].default_value = 0.42
        t.links.new(rnd.outputs["Value"], gt.inputs[0])
        mul.operation = "MULTIPLY"
        t.links.new(gt.outputs[0], mul.inputs[0])
        t.links.new(glass.outputs[0], mul.inputs[1])
        k = t.nodes.new("ShaderNodeMath")
        k.operation = "MULTIPLY"
        k.inputs[1].default_value = lit
        t.links.new(mul.outputs[0], k.inputs[0])
        b.inputs["Emission Color"].default_value = (1.0, 0.66, 0.3, 1)
        t.links.new(k.outputs[0], b.inputs["Emission Strength"])
    return m


def walled(w, d, h, material, bay, storey, at=(0, 0, 0)):
    """A box with its walls in bays and storeys, its foot at `at`."""
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("uv")
    x, y = w / 2, d / 2
    for (ax, ay), (bx, by), run in (((-x, -y), (x, -y), w), ((x, -y), (x, y), d), ((x, y), (-x, y), w), ((-x, y), (-x, -y), d)):
        f = bm.faces.new([bm.verts.new(p) for p in ((ax, ay, 0), (bx, by, 0), (bx, by, h), (ax, ay, h))])
        n, m = max(1, round(run / bay)), max(1, round(h / storey))
        for l, c in zip(f.loops, ((0, 0), (n, 0), (n, m), (0, m))):
            l[uv].uv = c
    me = bpy.data.meshes.new("walls")
    bm.to_mesh(me)
    o = bpy.data.objects.new("walls", me)
    me.uv_layers[0].name = "uv"
    bpy.context.scene.collection.objects.link(o)
    return add(o, material, at)


# A floor of the tower: two end bays and three between, its front FLOOR tall, seen a little from above so
# the top of the one under shows round it. (style, tile, tiles, slab, trim)
FLOORS = {
    "floor-0": ("glass_blue", 1, 4, 0xd9dde0, 0x8fa3b5),
    "floor-1": ("brick_red", 1, 5, 0xe9e2d4, 0xe9e2d4),
    "floor-2": ("tower_white", 1, 4, 0xf2f2ef, 0xc9cdd0),
    "floor-3": ("balcony_tower", 1, 4, 0xd8c39a, 0xd8c39a),
    "floor-4": ("heritage_stone", 1, 5, 0xe6d5ae, 0xe6d5ae),
    "floor-5": ("glass_teal", 1, 4, 0xcfd8d6, 0x7fa39b),
    "floor-6": ("miami_condo", 1, 4, 0xffffff, 0xffffff),
    "floor-7": ("concrete_office", 1, 4, 0xbfc3c6, 0xdfe2e4),
}
BAY, STOREY, BAYS, DEEP = 3.6, 3.6, 5, 5.0
TIP = math.radians(20)


def floor_shot(name):
    style, tile, of, slab, trim = FLOORS[name]
    fresh(64, sun=3.4, sun_at=(-0.7, -0.9, 1.0), soft=0.1)
    w = BAY * BAYS
    walled(w - 0.3, DEEP - 0.3, STOREY, wall(style, tile, of), BAY, STOREY, at=(0, 0, 0))
    edge = mat("slab", slab, 0.6)
    box(w, DEEP, 0.34, edge, at=(0, 0, 0.17), bevel=0.03)
    box(w - 0.1, DEEP - 0.1, 0.16, edge, at=(0, 0, STOREY - 0.08), bevel=0.02)
    pier = mat("pier", trim, 0.5)
    for i in range(BAYS + 1):
        box(0.24, 0.26, STOREY - 0.3, pier, at=(-w / 2 + 0.14 + (w - 0.28) * i / BAYS, -DEEP / 2 + 0.1, STOREY / 2), bevel=0.02)
    # (The top, a bare deck till the next comes.)
    box(w - 0.5, DEEP - 0.5, 0.06, mat("deck", 0x9c9c98, 0.85), at=(0, 0, STOREY + 0.01))
    high = STOREY * math.cos(TIP) + DEEP * math.sin(TIP)
    px = 720
    camera((0, -60 * math.cos(TIP), STOREY / 2 + 60 * math.sin(TIP)), (0, 0, STOREY / 2), w, px, round(px * high / w))
    shot(name)


for k in FLOORS:
    SHOTS[k] = lambda k=k: floor_shot(k)


@picture("podium")
def _():
    # What the tower stands on: two storeys of stone over shops.
    fresh(64, sun=3.4, sun_at=(-0.7, -0.9, 1.0), soft=0.1)
    w, h = BAY * 6, BAY * 2.1
    stone = mat("stone", 0xcfc8ba, 0.6)
    walled(w - 0.3, DEEP - 0.3, h * 0.5, wall("heritage_stone", 0, 5), BAY, h * 0.5)
    walled(w - 0.3, DEEP - 0.3, h * 0.5, wall("rockefeller", 2, 5), BAY, h * 0.5, at=(0, 0, h * 0.5))
    for z, t in ((0.15, 0.3), (h * 0.5, 0.3), (h - 0.18, 0.36)):
        box(w, DEEP + 0.1, t, stone, at=(0, 0, z), bevel=0.05)
    for i in range(7):
        box(0.42, 0.4, h - 0.3, stone, at=(-w / 2 + 0.22 + (w - 0.44) * i / 6, -DEEP / 2 + 0.05, h / 2), bevel=0.04)
    for i in range(6):
        c = mat("awn", (0x1f6f54, 0x9c2f2a)[i % 2], 0.8)
        box(BAY - 0.9, 1.0, 0.06, c, at=(-w / 2 + BAY * (i + 0.5), -DEEP / 2 - 0.35, h * 0.38), turn=(0.55, 0, 0))
    camera((0, -60 * math.cos(TIP), h / 2 + 60 * math.sin(TIP)), (0, 0, h / 2), w, 720, round(720 * (h * math.cos(TIP) + DEEP * math.sin(TIP)) / w))
    shot("podium")


# --- the skyline: towers seen from the street, a corner toward us ---

TOWERS = {
    # style, tile, tiles, width, depth, storeys, crown
    "tower-0": ("glass_blue", 1, 4, 26, 24, 40, "step"),
    "tower-1": ("brick_red", 1, 5, 24, 22, 16, "tank"),
    "tower-2": ("glass_dark", 1, 4, 24, 24, 48, "spire"),
    "tower-3": ("tower_white", 1, 4, 28, 20, 26, "plant"),
    "tower-4": ("rockefeller", 1, 5, 30, 24, 36, "deco"),
    "tower-5": ("glass_teal", 1, 4, 24, 26, 32, "slope"),
    "tower-6": ("heritage_stone", 1, 5, 30, 22, 12, "plant"),
    "tower-7": ("balcony_tower", 1, 4, 22, 22, 28, "plant"),
}


def tower(name, lit):
    style, tile, of, w, d, n, crown = TOWERS[name]
    fresh(40, sun=0 if lit else 4.0, sky=0.0 if lit else 0.9, sun_at=(-1.0, -0.55, 0.75), soft=0.05)
    bay, st = 4.4, 4.2
    skin_ = wall(style, tile, of, lit=3.0 if lit else 0)
    roof = mat("roof", 0x8d9093, 0.8)
    trim = mat("trim", 0xc9c9c4, 0.6)
    top = n * st

    def part(w, d, z, h):
        walled(w, d, h, skin_, bay, st, at=(0, 0, z))
        box(w + 0.8, d + 0.8, 1.1, trim if style not in ("glass_dark", "glass_blue") else roof, at=(0, 0, z + h + 0.3))

    if crown == "deco":
        part(w, d, 0, st * (n - 14))
        part(w * 0.74, d * 0.74, st * (n - 14), st * 8)
        part(w * 0.5, d * 0.5, st * (n - 6), st * 6)
        tube(0.9, 20, trim, at=(0, 0, top + 10), r2=0.1)
        top += 20
    elif crown == "step":
        part(w, d, 0, st * (n - 8))
        part(w * 0.66, d * 0.7, st * (n - 8), st * 8)
    elif crown == "spire":
        part(w, d, 0, top)
        box(w * 0.55, d * 0.55, 6, roof, at=(0, 0, top + 3))
        tube(0.7, 30, mat("mast", 0xdadada, 0.4), at=(0, 0, top + 18), r2=0.15)
        top += 33
    elif crown == "slope":
        part(w, d, 0, top)
        bm = bmesh.new()
        v = [bm.verts.new(p) for p in ((-w / 2, -d / 2, 0), (w / 2, -d / 2, 0), (w / 2, d / 2, 0), (-w / 2, d / 2, 0), (w / 2, -d / 2, 14), (w / 2, d / 2, 14))]
        for f in ((0, 1, 4), (3, 5, 2), (1, 2, 5, 4), (0, 4, 5, 3)):
            bm.faces.new([v[i] for i in f])
        me = bpy.data.meshes.new("s")
        bm.to_mesh(me)
        o = bpy.data.objects.new("s", me)
        bpy.context.scene.collection.objects.link(o)
        add(o, mat("slope", 0x3f7f78, 0.15, coat=0.6), at=(0, 0, top + 0.6))
        top += 14
    else:
        part(w, d, 0, top)
        box(w * 0.5, d * 0.45, 5, roof, at=(w * 0.1, 0, top + 2.5))
        if crown == "tank":
            tube(3, 6, mat("wood", 0x7a5436, 0.8), at=(-w * 0.25, 0, top + 7))
            tube(3.3, 2.4, roof, at=(-w * 0.25, 0, top + 11.2), r2=0.1)
            for a in range(4):
                tube(0.25, 4, roof, at=(-w * 0.25 + 2 * math.cos(a * 1.57), 2 * math.sin(a * 1.57), top + 2))
            top += 7
        top += 6
    turn = math.radians(28)
    across = (w * math.cos(turn) + d * math.sin(turn)) * 1.04
    px = 132
    camera((600 * math.sin(-turn), -600 * math.cos(turn), top / 2), (0, 0, top / 2), across, px, round(px * (top + 1) / across))
    shot(name + ("~" if lit else ""))


for k in TOWERS:
    SHOTS[k] = lambda k=k: (tower(k, False), tower(k, True))


# --- along the street ---

def tree(name, kind, view):
    fresh(96, sun=4.4, sky=1.25, sun_at=(-0.6, -0.8, 1.0) if view == "side" else (-0.5, 0.6, 1.1))
    f = json.load(open(os.path.join(IN, "trees.json")))[kind]
    p, n = f["p"], len(f["p"]) // 3
    me = bpy.data.meshes.new(kind)
    me.from_pydata([(p[i * 3], -p[i * 3 + 2], p[i * 3 + 1]) for i in range(n)], [], [f["i"][k:k + 3] for k in range(0, len(f["i"]), 3)])
    uv = me.uv_layers.new(name="uv")
    for l in me.loops:
        uv.data[l.index].uv = (f["uv"][l.vertex_index * 2], 1 - f["uv"][l.vertex_index * 2 + 1])
    me.normals_split_custom_set_from_vertices([Vector((f["n"][i * 3], -f["n"][i * 3 + 2], f["n"][i * 3 + 1])).normalized() for i in range(n)])
    m = mat("leaves", rough=0.6)
    t = m.node_tree
    tex, b = t.nodes.new("ShaderNodeTexImage"), t.nodes["Principled BSDF"]
    tex.image = bpy.data.images.load(os.path.join(PUBLIC, "cities/kit/foliage.webp"))
    t.links.new(tex.outputs[0], b.inputs["Base Color"])
    cut = t.nodes.new("ShaderNodeMath")
    cut.operation = "GREATER_THAN"
    t.links.new(tex.outputs[1], cut.inputs[0])
    t.links.new(cut.outputs[0], b.inputs["Alpha"])
    o = bpy.data.objects.new(kind, me)
    bpy.context.scene.collection.objects.link(o)
    me.materials.append(m)
    bpy.context.scene.cycles.transparent_max_bounces = 24
    lo, hi = [min(v.co[a] for v in me.vertices) for a in range(3)], [max(v.co[a] for v in me.vertices) for a in range(3)]
    c = [(lo[a] + hi[a]) / 2 for a in range(3)]
    if view == "top":
        camera((c[0], c[1], hi[2] + 20), (c[0], c[1], 0), max(hi[0] - lo[0], hi[1] - lo[1]) * 1.02, 220)
    else:
        w, h = (hi[0] - lo[0]) * 1.02, (hi[2] - lo[2]) * 1.02
        camera((c[0], -60, c[2]), tuple(c), w, 200, round(200 * h / w))
    shot(name)


for k, kind in enumerate(("maple", "cherry", "linden")):
    SHOTS[f"tree-{k}"] = lambda k=k, kind=kind: tree(f"tree-{k}", kind, "side")
    SHOTS[f"treetop-{k}"] = lambda k=k, kind=kind: tree(f"treetop-{k}", kind, "top")


def hurdle(name, px, turn=0.0, copies=1, gap=0.0):
    fresh(64, sun=3.4, sun_at=(0.5, -0.8, 1.0))
    sizes = []
    for i in range(copies):
        before = set(bpy.data.objects)
        r, size = kit(name, turn)
        r.location.x += (i - (copies - 1) / 2) * (size[0] + gap)
        sizes.append(size)
        r.name = f"r{i}"
    w, h = (sizes[0][0] + gap) * copies - gap, sizes[0][2]
    camera((0, -30, h / 2 + 2.2), (0, 0, h / 2), w * 1.03, px, round(px * h * 1.07 / (w * 1.03)))
    print("SIZE", name, sizes[0])
    shot(f"block-{name}")


SHOTS["block-cone"] = lambda: hurdle("cone", 150, copies=2, gap=0.12)
SHOTS["block-drum"] = lambda: hurdle("drum", 120)
SHOTS["block-barrier"] = lambda: hurdle("barrier", 300, turn=math.pi / 2)
SHOTS["block-barricade"] = lambda: hurdle("barricade", 200, turn=math.pi / 2)
SHOTS["block-dumpster"] = lambda: hurdle("dumpster", 240)
SHOTS["block-bricks"] = lambda: hurdle("bricks", 200)


# --- the rev counter ---

@picture("dial")
def _():
    fresh(96, sun=2.2, sky=0.8, sun_at=(-0.5, -1.0, 1.0))
    camera((0, -20, 0), (0, 0, 0), 2.1, 640)
    chrome = mat("chrome", 0xe8ecef, 0.12, metal=1.0)
    ring(0.985, 0.05, chrome, turn=(math.pi / 2, 0, 0), squash=(1, 1, 1.6))
    ring(0.915, 0.03, mat("inner", 0x0c0d0f, 0.35), turn=(math.pi / 2, 0, 0), squash=(1, 1, 1.5))
    face = mat("face", 0x101317, 0.45, coat=0.25)
    t = face.node_tree
    # Woven, as carbon fibre is.
    co, ck, bump = t.nodes.new("ShaderNodeTexCoord"), t.nodes.new("ShaderNodeTexChecker"), t.nodes.new("ShaderNodeMix")
    ck.inputs["Scale"].default_value = 34
    ck.inputs["Color1"].default_value, ck.inputs["Color2"].default_value = (0.006, 0.007, 0.009, 1), (0.02, 0.023, 0.028, 1)
    t.links.new(co.outputs["Object"], ck.inputs["Vector"])
    t.links.new(ck.outputs[0], t.nodes["Principled BSDF"].inputs["Base Color"])
    tube(0.93, 0.04, face, at=(0, 0.05, 0), turn=(math.pi / 2, 0, 0), sides=128)
    ring(0.52, 0.006, mat("fine", 0x50565c, 0.3, metal=1.0), at=(0, 0.03, 0), turn=(math.pi / 2, 0, 0))


@picture("hub")
def _():
    fresh(64, sun=2.4, sun_at=(-0.5, -1.0, 1.0))
    camera((0, -20, 0), (0, 0, 0), 2.1, 128)
    tube(1, 0.5, mat("hub", 0x24272b, 0.3, metal=0.8), turn=(math.pi / 2, 0, 0), bevel=0.2)
    tube(0.55, 0.1, mat("cap", 0xc9ced2, 0.2, metal=1.0), at=(0, -0.28, 0), turn=(math.pi / 2, 0, 0), bevel=0.05)


NAMED = {"ball", "tyre", "hubcap", "donut", "cone", "dial", "hub"}
for name, make in SHOTS.items():
    if ONLY and not any(name == o or (o.endswith("*") and name.startswith(o[:-1])) for o in ONLY):
        continue
    make()
    if name in NAMED:
        shot(name)

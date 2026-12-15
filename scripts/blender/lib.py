"""Shared helpers for World Drive's Blender model scripts (scripts/blender/*.py).

They run in Blender's Python module (pip install bpy) with no screen. Positions are given in the
game's frame: metres, y up, the front toward -z (as three.js has it); g() turns them into Blender's
(z up), which the glTF exporter turns back. Each part of a model is a named node in the GLB
(body, driver, head, wheel_front, ...), which src/drive-app/rides/art.js puts in place of the part
the code draws.

Material names carry what the Garage does with them: 'paint' is the bodywork's paint, 'rim' the
rims' (see art.js).
"""
import math
import os
import sys

import bpy  # (first: bmesh comes with it)
import bmesh
from mathutils import Matrix, Vector


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def g(x, y, z):
    """The game's ( x, y, z ) (y up, front -z) in Blender's frame (z up)."""
    return Vector((x, -z, y))


def srgb(hex_colour):
    c = [((hex_colour >> s) & 255) / 255 for s in (16, 8, 0)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c)


_mats = {}


def mat(name, colour, rough=0.5, metal=0.0, emit=None, strength=1.0, alpha=1.0):
    if name in _mats:
        return _mats[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*srgb(colour), 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if emit is not None:
        b.inputs["Emission Color"].default_value = (*srgb(emit), 1)
        b.inputs["Emission Strength"].default_value = strength
    if alpha < 1:
        b.inputs["Alpha"].default_value = alpha
        m.blend_method = "BLEND"
    _mats[name] = m
    return m


def link(obj):
    bpy.context.scene.collection.objects.link(obj)
    return obj


def _curve_object(name, splines, material, bevel=0.0, extrude=0.0, resolution=3, fill="FULL", cyclic=False, kind="POLY"):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D" if kind != "PLANE" else "2D"
    cu.bevel_depth = bevel
    cu.bevel_resolution = resolution
    cu.extrude = extrude
    cu.fill_mode = fill if kind != "PLANE" else "BOTH"
    cu.use_fill_caps = True
    cu.resolution_u = 4
    for pts in splines:
        if kind == "SMOOTH":
            sp = cu.splines.new("BEZIER")
            sp.bezier_points.add(len(pts) - 1)
            for bp, p in zip(sp.bezier_points, pts):
                bp.co = p
                bp.handle_left_type = bp.handle_right_type = "AUTO"
        else:
            sp = cu.splines.new("POLY")
            sp.points.add(len(pts) - 1)
            for sp_pt, p in zip(sp.points, pts):
                sp_pt.co = (*p, 1)
        sp.use_cyclic_u = cyclic
    o = bpy.data.objects.new(name, cu)
    cu.materials.append(material)
    link(o)
    return o


def to_mesh(o):
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.convert(target="MESH")
    return bpy.context.active_object


def tube(a, b, r, material, name="tube"):
    """A round tube between two game points."""
    return bent([a, b], r, material, name, smooth=False)


def bent(points, r, material, name="bent", smooth=True, resolution=1):
    o = _curve_object(name, [[g(*p) for p in points]], material, bevel=r, resolution=resolution, kind="SMOOTH" if smooth else "POLY")
    return to_mesh(o)


def sample(points, steps=8):
    """Points [ a, b ] (or [ a, b, ca, cb ]: a quadratic bend toward ( ca, cb )) as a polyline."""
    out = [tuple(points[0][:2])]
    for p in points[1:]:
        a0 = out[-1]
        if len(p) == 2:
            out.append((p[0], p[1]))
        else:
            for i in range(1, steps + 1):
                t = i / steps
                x = (1 - t) ** 2 * a0[0] + 2 * (1 - t) * t * p[2] + t * t * p[0]
                y = (1 - t) ** 2 * a0[1] + 2 * (1 - t) * t * p[3] + t * t * p[1]
                out.append((x, y))
    if math.dist(out[0], out[-1]) < 1e-6:
        out.pop()
    return out


def panel(profile, x0, x1, material, bevel=0.02, name="panel", steps=8, warp=None):
    """A side profile in the game's ( z, y ) made solid across x from x0 to x1, its edges rounded."""
    pts = sample(profile, steps)
    half = (x1 - x0) / 2
    mid = (x0 + x1) / 2
    # The curve lies in its own xy plane (x along -z, y up) and extrudes along its z (across x).
    splines = [[Vector((-z, y, 0)) for z, y in pts]]
    o = _curve_object(name, splines, material, bevel=bevel, extrude=max(0.0005, half - bevel), resolution=3, cyclic=True, kind="PLANE")
    o.data.offset = -bevel
    o.matrix_world = Matrix(((0, 0, 1, mid), (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
    o = to_mesh(o)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if warp:
        warp_mesh(o, warp)
    return o


def plan(outline, y0, y1, z, material, bevel=0.02, name="plan", warp=None):
    """An outline seen from above ( x, z offsets round z ) made solid between heights y0 and y1."""
    splines = [[Vector((x, -(z + dz), 0)) for x, dz in outline]]
    o = _curve_object(name, splines, material, bevel=bevel, extrude=max(0.0005, (y1 - y0) / 2 - bevel), resolution=3, cyclic=True, kind="PLANE")
    o.data.offset = -bevel
    o.location = (0, 0, (y0 + y1) / 2)
    o = to_mesh(o)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if warp:
        warp_mesh(o, warp)
    return o


def rounded_rect(w, h, r, steps=4):
    x, y = w / 2, h / 2
    pts = []
    for cx, cy, a0 in ((x - r, -y + r, -90), (x - r, y - r, 0), (-x + r, y - r, 90), (-x + r, -y + r, 180)):
        for i in range(steps + 1):
            a = math.radians(a0 + 90 * i / steps)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def warp_mesh(o, fn):
    """Move each vertex: fn( x, y, z ) in the game's frame gives its new ( x, y, z )."""
    for v in o.data.vertices:
        x, gz, y = v.co.x, -v.co.y, v.co.z
        nx, ny, nz = fn(x, y, gz)
        v.co = g(nx, ny, nz)
    o.data.update()


def subsurf(o, levels=2, crease_sharp=False):
    m = o.modifiers.new("subsurf", "SUBSURF")
    m.levels = levels
    m.render_levels = levels
    return apply_mods(o)


def apply_mods(o):
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    for m in list(o.modifiers):
        bpy.ops.object.modifier_apply(modifier=m.name)
    return o


def lathe(profile, material, segments=32, name="lathe", axis="X"):
    """A profile [ ( r, along ) ] turned about an axis through the origin: X (an axle) or Y (up)."""
    bm = bmesh.new()
    rings = []
    for i in range(segments):
        a = 2 * math.pi * i / segments
        ring = []
        for r, t in profile:
            if axis == "X":
                ring.append(bm.verts.new(g(t, r * math.cos(a), r * math.sin(a))))
            else:
                ring.append(bm.verts.new(g(r * math.cos(a), t, r * math.sin(a))))
        rings.append(ring)
    for i in range(segments):
        a, b = rings[i], rings[(i + 1) % segments]
        for j in range(len(profile) - 1):
            try:
                bm.faces.new((a[j], a[j + 1], b[j + 1], b[j]))
            except ValueError:
                pass
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    o = link(bpy.data.objects.new(name, me))
    me.materials.append(material)
    return o


def box(size, at, material, bevel=0.0, name="box", rot=(0, 0, 0), segs=2):
    """A box size ( x, y, z ) in the game's frame, its middle at `at`, turned by rot (game x, y, z)."""
    sx, sy, sz = size
    bpy.ops.mesh.primitive_cube_add(size=1)
    o = bpy.context.active_object
    o.name = name
    o.scale = (sx, sz, sy)
    bpy.ops.object.transform_apply(scale=True)
    if bevel:
        m = o.modifiers.new("bevel", "BEVEL")
        m.width = bevel
        m.segments = segs
        apply_mods(o)
    o.rotation_euler = (rot[0], -rot[2], rot[1])
    o.location = g(*at)
    bpy.ops.object.transform_apply(location=True, rotation=True)
    o.data.materials.append(material)
    return o


def cylinder(r, depth, at, material, axis="X", verts=24, name="cyl", r2=None, cap=True):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, radius2=r if r2 is None else r2, depth=depth, end_fill_type="NGON" if cap else "NOTHING")
    o = bpy.context.active_object
    o.name = name
    if axis == "X":
        o.rotation_euler = (0, math.pi / 2, 0)
    elif axis == "Z":
        o.rotation_euler = (math.pi / 2, 0, 0)
    o.location = g(*at)
    bpy.ops.object.transform_apply(location=True, rotation=True)
    o.data.materials.append(material)
    return o


def sphere(r, at, material, scale=(1, 1, 1), name="sphere", segs=16, rings=10):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=rings, radius=r)
    o = bpy.context.active_object
    o.name = name
    o.scale = (scale[0], scale[2], scale[1])
    o.location = g(*at)
    bpy.ops.object.transform_apply(location=True, scale=True)
    o.data.materials.append(material)
    return o


def blob(name, elements, material, resolution=0.02, threshold=0.6):
    """A smooth body from metaball capsules and balls, melted together where they meet: elements are
    ( 'ball', at, r ) or ( 'capsule', a, b, r ) or ( 'ellipsoid', at, r, ( sx, sy, sz ) ) in the
    game's frame."""
    mb = bpy.data.metaballs.new(name)
    mb.resolution = resolution
    mb.render_resolution = resolution
    mb.threshold = threshold
    o = link(bpy.data.objects.new(name, mb))
    for e in elements:
        if e[0] == "ball":
            el = mb.elements.new(type="BALL")
            el.co = g(*e[1])
            el.radius = e[2]
        elif e[0] == "ellipsoid":
            el = mb.elements.new(type="ELLIPSOID")
            el.co = g(*e[1])
            el.radius = e[2]
            sx, sy, sz = e[3]
            el.size_x, el.size_y, el.size_z = sx, sz, sy
            if len(e) > 4:
                rx, ry, rz = e[4]
                from mathutils import Euler
                el.rotation = Euler((rx, -rz, ry)).to_quaternion()
        else:
            a, b, r = g(*e[1]), g(*e[2]), e[3]
            el = mb.elements.new(type="CAPSULE")
            el.co = (a + b) / 2
            el.radius = r
            d = b - a
            el.size_x = d.length / 2
            el.rotation = Vector((1, 0, 0)).rotation_difference(d.normalized())
    mb.materials.append(material)
    bpy.context.view_layer.update()
    return to_mesh(o)


def decimate(o, ratio):
    m = o.modifiers.new("dec", "DECIMATE")
    m.ratio = ratio
    return apply_mods(o)


def join(objs, name):
    objs = [o for o in objs if o is not None]
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1:
        bpy.ops.object.join()
    o = bpy.context.active_object
    o.name = name
    o.data.name = name
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return o


def smooth(o, angle=40):
    """Smooth shading, split at edges sharper than `angle` (None: smooth all over)."""
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    if o.get("soft"):
        return o
    bpy.ops.object.shade_auto_smooth(angle=math.radians(angle))
    apply_mods(o)
    return o


def recentre(o, pivot):
    """Move a part's origin to `pivot` (game frame) so the game can turn it about there."""
    p = g(*pivot)
    o.data.transform(Matrix.Translation(-p))
    o.location = p
    return o


def node(name, parts, pivot=None, angle=40):
    """Parts joined into one named node: each shaded smooth, split at its own sharp edges first
    (a moulded part, marked "soft", smooth all over)."""
    parts = [o for o in parts if o is not None]
    if os.environ.get("PARTS"):
        for o in sorted(parts, key=tris, reverse=True)[:12]:
            print("  PART", name, o.name, [m.name for m in o.data.materials], tris(o))
    for o in parts:
        if o.get("soft"):
            continue
        smooth(o, angle)
    o = join(parts, name)
    if pivot is not None:
        recentre(o, pivot)
    return o


def bake_ao(nodes, samples=128, floor=0.4, distance=0.4, ground=True, ground_size=40):
    """Ambient occlusion baked into each node's vertex colours (COLOR_0), which three.js multiplies
    into the material's colour: shade in the creases that the game's lights alone don't give.
    Kept to floor..1 so a crease is darker, not black. With `ground`, a floor under them too."""
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.device = "CPU"
    s.cycles.samples = samples
    s.world = s.world or bpy.data.worlds.new("bake")
    s.world.light_settings.distance = distance
    floor_obj = None
    if ground:
        bpy.ops.mesh.primitive_plane_add(size=ground_size, location=(0, 0, -0.002))
        floor_obj = bpy.context.active_object
    for o in nodes:
        attr = o.data.color_attributes.new("ao", "BYTE_COLOR", "POINT")
        o.data.color_attributes.active_color = attr
        bpy.ops.object.select_all(action="DESELECT")
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
        # Smoothed over each vertex's neighbours a few times (the bake's noise out), then kept to
        # floor..1.
        vals = [d.color[0] for d in attr.data]
        nbrs = [[] for _ in vals]
        for e in o.data.edges:
            a, b = e.vertices
            nbrs[a].append(b)
            nbrs[b].append(a)
        for _ in range(3):
            vals = [(v * 2 + sum(vals[j] for j in n)) / (2 + len(n)) for v, n in zip(vals, nbrs)]
        for d, v in zip(attr.data, vals):
            v = floor + (1 - floor) * v
            d.color = (v, v, v, 1)
    if floor_obj:
        bpy.data.objects.remove(floor_obj)


def tris(o):
    if o.type != "MESH":
        return 0
    return sum(len(p.vertices) - 2 for p in o.data.polygons)


def export(path, nodes, extras=False):
    """The nodes to a GLB (with extras: each node's custom properties as its glTF extras)."""
    for o in nodes:
        print("NODE", o.name, "tris", tris(o))
    print("TOTAL_TRIS", sum(tris(o) for o in nodes))
    bpy.ops.object.select_all(action="DESELECT")
    for o in nodes:
        o.select_set(True)
    os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True, export_apply=True, export_yup=True, export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_extras=extras)


def studio(target=(0, 0.5, 0), size=2.0):
    """A floor, sky and sun for preview renders."""
    bpy.ops.mesh.primitive_plane_add(size=80, location=(0, 0, 0))
    bpy.context.active_object.data.materials.append(mat("_floor", 0x9aa3ad, 0.9))
    world = bpy.data.worlds.new("sky")
    bpy.context.scene.world = world
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.75, 0.82, 0.92, 1)
    world.node_tree.nodes["Background"].inputs[1].default_value = 0.8
    bpy.ops.object.light_add(type="SUN", rotation=(math.radians(40), math.radians(-25), math.radians(140)))
    bpy.context.active_object.data.energy = 3.2
    bpy.context.active_object.data.angle = math.radians(3)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.device = "CPU"
    s.cycles.samples = 40
    s.cycles.use_denoising = True
    s.render.resolution_x, s.render.resolution_y = 900, 600
    s.view_settings.view_transform = "AgX"
    cam = link(bpy.data.objects.new("cam", bpy.data.cameras.new("cam")))
    s.camera = cam
    return cam


def shoot(cam, path, eye, target, lens=50):
    cam.location = g(*eye)
    d = g(*target) - g(*eye)
    cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = lens
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


def library_item(item, nodes, out=None, ao=True, ao_samples=96, ao_floor=0.45, ao_distance=0.5, plain=()):
    """Finishes a library model (scripts/blender/library/<id>.py): AO baked into its vertex colours
    (with a ground under it), then <out>/<id>.glb and <out>/<id>.json (the ITEM block: id, name,
    category, keywords, size) for `npm run blender-model` to compress, check and list. `out` is the
    script's last argument (the command passes its work folder). `plain` nodes (glass, say) are
    exported too but get no AO and cast none."""
    out = out or (sys.argv[-1] if len(sys.argv) > 1 and not sys.argv[-1].endswith(".py") else ".")
    for o in plain:
        o.hide_render = True
    if ao:
        bake_ao(nodes, samples=ao_samples, floor=ao_floor, distance=ao_distance, ground_size=max(40, 4 * max(item.get("size", (10, 10, 10)))))
    for o in plain:
        o.hide_render = False
    path = os.path.join(out, item["id"] + ".glb")
    export(path, [*nodes, *plain])
    import json
    with open(os.path.join(out, item["id"] + ".json"), "w") as f:
        json.dump(item, f, indent="\t")
    print("WROTE", path)
    return path


def hard(o, angle=50):
    """Hard-surface shading: smooth, split at edges sharper than `angle`, with weighted normals that
    keep flat faces flat and let bevels catch the light (Blender's "harden normals"). Marks the part
    "soft" so node() leaves its normals alone."""
    for p in o.data.polygons:
        p.use_smooth = True
    o.data.set_sharp_from_angle(angle=math.radians(angle))
    wn = o.modifiers.new("wn", "WEIGHTED_NORMAL")
    wn.mode = "FACE_AREA"
    wn.keep_sharp = True
    wn.use_face_influence = True
    wn.weight = 50
    apply_mods(o)
    o["soft"] = 1
    return o


def rbox(size, at, material, bevel=0.01, segs=2, step=None, name="rbox", rot=(0, 0, 0), base=False, matrix=None):
    """A box ( x, y, z ) in the game's frame, its middle at `at` (with base, `at` is the middle of its
    bottom), turned by rot (game x, y, z), its edges bevelled and shaded hard (see hard()). With step,
    its faces are cut into cells about that size, so baked AO has vertices to land on across a big
    face. (matrix: a Blender-frame placement used instead of at and rot.)"""
    sx, sy, sz = size
    at = (at[0], at[1] + sy / 2, at[2]) if base else at
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=(sx, sz, sy), verts=bm.verts)
    if step:
        for axis, length in ((0, sx), (1, sz), (2, sy)):
            cuts = int(round(length / step)) - 1
            if cuts < 1:
                continue
            edges = [e for e in bm.edges if abs((e.verts[0].co - e.verts[1].co)[axis]) > length * 0.5]
            bmesh.ops.subdivide_edges(bm, edges=edges, cuts=cuts, use_grid_fill=True)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = link(bpy.data.objects.new(name, me))
    me.materials.append(material)
    bevel = min(bevel, min(size) / 2.2)
    if bevel > 0.0005:
        m = o.modifiers.new("bevel", "BEVEL")
        m.width = bevel
        m.segments = segs
        m.limit_method = "ANGLE"
        m.face_strength_mode = "FSTR_ALL"
        m.harden_normals = False
        apply_mods(o)
    if matrix is not None:
        o.matrix_world = matrix
    else:
        o.rotation_euler = (rot[0], -rot[2], rot[1])
        o.location = g(*at)
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return hard(o)


def member(a, b, w, d, material, bevel=0.006, name="member", roll=0.0, step=None):
    """A square-cut member (a timber, a box section) from game point a to b: w across, d deep (d
    toward up, as near as its slope allows), its edges bevelled."""
    pa, pb = g(*a), g(*b)
    v = pb - pa
    q = v.to_track_quat("-Y", "Z")
    m = Matrix.Translation((pa + pb) / 2) @ q.to_matrix().to_4x4() @ Matrix.Rotation(roll, 4, "Y")
    return rbox((w, d, v.length), (0, 0, 0), material, bevel=bevel, name=name, matrix=m, step=step)


def fillet(points, radius, steps=3):
    """A polyline (game points) with its corners rounded to `radius` (as a bar is bent)."""
    pts = [Vector(p) for p in points]
    out = [pts[0]]
    for i in range(1, len(pts) - 1):
        a, b, c = pts[i - 1], pts[i], pts[i + 1]
        u, v = (a - b).normalized(), (c - b).normalized()
        turn = math.pi - u.angle(v)
        if turn < 1e-3:
            out.append(b)
            continue
        d = min(radius / math.tan((math.pi - turn) / 2), (a - b).length / 2, (c - b).length / 2)
        p0, p1 = b + u * d, b + v * d
        for k in range(steps + 1):
            t = k / steps
            out.append((1 - t) ** 2 * p0 + 2 * (1 - t) * t * b + t * t * p1)
    out.append(pts[-1])
    return [tuple(p) for p in out]


def bar(points, r, material, bend=None, sides=8, name="bar", steps=3):
    """A round bar (rebar, rod, pipe) along game points, its corners bent to `bend` (default 3 r) in
    `steps` pieces."""
    pts = fillet(points, bend if bend is not None else 3 * r, steps) if len(points) > 2 else points
    o = _curve_object(name, [[g(*p) for p in pts]], material, bevel=r, resolution=max(0, sides // 4 - 1), kind="POLY")
    o.data.use_fill_caps = True
    return to_mesh(o)

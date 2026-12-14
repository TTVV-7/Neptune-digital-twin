"""Touches up a library model in headless Blender (the `bpy` module from PyPI, no GUI).

    python scripts/blender-touchup.py in.glb out.glb [--light] [--bevel-max 0.02] [--bevel-min 0.0015]
        [--bevel-factor 0.08] [--bevel-angle 40] [--smooth-angle 50] [--merge 0.0005] [--no-bevel]
        [--no-materials] [--report report.json]

Full pass (items built in code and baked by scripts/bake-procedural.mjs):
  - merge by distance, per mesh, so the parts' loose triangles become connected solids;
  - a small bevel on hard edges (over --bevel-angle), sized to each part: --bevel-factor of its
    thickness (3 x volume / area), no more than --bevel-max nor a fifth of its smallest side, one
    segment; parts thinner than that (--bevel-min) are left square, so thin plates don't blow up;
  - smooth shading by angle (--smooth-angle) and a Weighted Normal modifier using the bevel's face
    strengths (Blender's "harden normals"), so flat faces stay flat, bevels catch the light and
    curved parts (tanks, wheels, pipes) shade smoothly;
  - PBR roughness set by what a material looks like (steel, paint, rubber, concrete, timber);
    textured, glowing and see-through materials are left alone;
  - UV maps dropped from meshes with no texture.
Light pass (--light, for downloaded models): drops loose vertices and edges, merges only
exactly coincident vertices, keeps authored normals (or smooths by angle where there are none)
and touches only untextured materials; textures are kept.

The result is written uncompressed; scripts/touchup.mjs compresses it as add-asset.mjs does.
Needs Blender's Python module: pip install bpy (5.3.x wants Python 3.13).
"""

import argparse
import colorsys
import json
import math
import sys

import bpy  # first: bmesh and mathutils come with it
import bmesh
from mathutils import Vector


def parse():
    p = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    p.add_argument('input')
    p.add_argument('output')
    p.add_argument('--light', action='store_true', help='lighter pass for downloaded models')
    p.add_argument('--merge', type=float, default=None, help='merge distance in metres')
    p.add_argument('--no-bevel', action='store_true')
    p.add_argument('--bevel-max', type=float, default=0.02)
    p.add_argument('--bevel-min', type=float, default=0.0015)
    p.add_argument('--bevel-factor', type=float, default=0.08)
    p.add_argument('--bevel-angle', type=float, default=40.0)
    p.add_argument('--smooth-angle', type=float, default=50.0)
    p.add_argument('--no-materials', action='store_true')
    p.add_argument('--report', help='write what was done as JSON here')
    return p.parse_args()


def world_scale(obj):
    s = obj.matrix_world.to_scale()
    return (abs(s.x) + abs(s.y) + abs(s.z)) / 3 or 1.0


def islands(bm):
    """Connected groups of faces (through shared edges)."""
    seen = set()
    out = []
    for f in bm.faces:
        if f.index in seen:
            continue
        stack = [f]
        seen.add(f.index)
        group = []
        while stack:
            face = stack.pop()
            group.append(face)
            for e in face.edges:
                for g in e.link_faces:
                    if g.index not in seen:
                        seen.add(g.index)
                        stack.append(g)
        out.append(group)
    return out


def thickness(faces):
    """About how thick a part is: 3 x volume / area (half a cube's side, 1.5 x a plate's thickness),
    capped by its box's smallest side. Open shells fall back to the box."""
    area = 0.0
    volume = 0.0
    lo = Vector((math.inf,) * 3)
    hi = Vector((-math.inf,) * 3)
    for f in faces:
        area += f.calc_area()
        vs = [v.co for v in f.verts]
        for co in vs:
            lo = Vector(map(min, lo, co))
            hi = Vector(map(max, hi, co))
        for i in range(1, len(vs) - 1):
            volume += vs[0].dot(vs[i].cross(vs[i + 1])) / 6
    smallest = min(hi - lo)
    if area <= 0:
        return 0.0, smallest
    t = 3 * abs(volume) / area
    if t <= 0:
        t = smallest / 2
    return min(t, smallest), smallest


def plane_key(n, d):
    return (round(n.x, 2) + 0.0, round(n.y, 2) + 0.0, round(n.z, 2) + 0.0, round(d, 3))


def contact_faces(meshes):
    """Faces pressed flat against another part's face, in any mesh (a stripe band on the next one,
    a box sat on another): their edges aren't bevelled, or the join would show as a groove.
    meshes: [(obj, bm, parts)]. Returns a set of (mesh number, face index)."""
    planes = {}
    for m, (obj, bm, parts) in enumerate(meshes):
        mw = obj.matrix_world
        nm = mw.to_3x3().inverted_safe().transposed()
        for p, faces in enumerate(parts):
            for f in faces:
                if f.calc_area() <= 1e-8:
                    continue
                n = (nm @ f.normal).normalized()
                cos = [mw @ v.co for v in f.verts]
                lo = [min(c[i] for c in cos) for i in range(3)]
                hi = [max(c[i] for c in cos) for i in range(3)]
                planes.setdefault(plane_key(n, n.dot(cos[0])), []).append(((m, p), (m, f.index), lo, hi))
    out = set()
    for (x, y, z, d), faces in planes.items():
        for dd in (-0.001, 0, 0.001):
            other = planes.get((-x + 0.0, -y + 0.0, -z + 0.0, round(-d + dd, 3)))
            if not other:
                continue
            for part, face, lo, hi in faces:
                for gpart, gface, glo, ghi in other:
                    if gpart != part and all(lo[i] <= ghi[i] + 0.001 and glo[i] <= hi[i] + 0.001 for i in range(3)):
                        out.add(face)
                        out.add(gface)
                        break
    return out


def bevel_mesh(bm, parts, contact, scale, a):
    """Bevels each part's hard edges by a width sized to the part, but not where it's pressed
    against another (contact: face indices). Returns the number of edges bevelled."""
    limit = math.radians(a.bevel_angle)
    buckets = {}
    for faces in parts:
        t, smallest = thickness(faces)
        width = min(a.bevel_factor * t * scale, a.bevel_max, smallest * scale / 5)
        if width < a.bevel_min:
            continue
        # A few widths, so each is one bevel operation.
        key = round(math.log(width / a.bevel_min, 1.35))
        edges = buckets.setdefault(key, set())
        for f in faces:
            for e in f.edges:
                if len(e.link_faces) == 2 and e.calc_face_angle(0) > limit and not any(g.index in contact for g in e.link_faces):
                    edges.add(e)
    count = 0
    for key, edges in buckets.items():
        edges = [e for e in edges if e.is_valid]
        if not edges:
            continue
        width = a.bevel_min * 1.35 ** key / scale
        bmesh.ops.bevel(bm, geom=edges, offset=width, offset_type='OFFSET', profile_type='SUPERELLIPSE',
                        segments=1, profile=0.5, affect='EDGES', clamp_overlap=True, loop_slide=True,
                        face_strength_mode='ALL', miter_outer='SHARP', miter_inner='SHARP')
        count += len(edges)
    return count


def triangles(bm):
    return sum(len(f.verts) - 2 for f in bm.faces)


def open_mesh(obj, a):
    """The mesh as bmesh, cleaned up: loose vertices and edges dropped, close vertices merged."""
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    before = triangles(bm)
    loose = [v for v in bm.verts if not v.link_faces]
    if loose:
        bmesh.ops.delete(bm, geom=loose, context='VERTS')
    loose_edges = [e for e in bm.edges if not e.link_faces]
    if loose_edges:
        bmesh.ops.delete(bm, geom=loose_edges, context='EDGES')
    count = len(bm.verts)
    merge = a.merge if a.merge is not None else (0.00001 if a.light else 0.0005)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=merge / world_scale(obj))
    bm.faces.index_update()
    return bm, before, count - len(bm.verts)


def close_mesh(obj, bm, a):
    """Back to the mesh, shaded smooth by angle with weighted normals (face strengths from the bevel)."""
    for f in bm.faces:
        f.smooth = True
    mesh = obj.data
    bm.to_mesh(mesh)
    bm.free()
    if mesh.has_custom_normals:
        clear_custom_normals(obj)
    mesh.set_sharp_from_angle(angle=math.radians(a.smooth_angle))
    wn = obj.modifiers.new('WeightedNormal', 'WEIGHTED_NORMAL')
    wn.mode = 'FACE_AREA'
    wn.keep_sharp = True
    wn.use_face_influence = not a.light
    wn.weight = 50


def touch_up_meshes(objects, a, report):
    meshes = []
    for obj in objects:
        if a.light and obj.data.has_custom_normals:
            # Authored normals: kept, and the mesh with them.
            n = sum(len(p.vertices) - 2 for p in obj.data.polygons)
            report['meshes'].append({'name': obj.name, 'triangles': [n, n], 'merged': 0, 'bevelled_edges': 0, 'kept_normals': True})
            continue
        bm, before, merged = open_mesh(obj, a)
        meshes.append((obj, bm, islands(bm), before, merged))
    bevel = not a.light and not a.no_bevel
    contact = contact_faces([m[:3] for m in meshes]) if bevel else set()
    for m, (obj, bm, parts, before, merged) in enumerate(meshes):
        bevelled = 0
        if bevel:
            bevelled = bevel_mesh(bm, parts, {f for (i, f) in contact if i == m}, world_scale(obj), a)
        after = triangles(bm)
        close_mesh(obj, bm, a)
        report['meshes'].append({'name': obj.name, 'triangles': [before, after], 'merged': merged,
                                 'bevelled_edges': bevelled, 'kept_normals': False})


def clear_custom_normals(obj):
    with bpy.context.temp_override(object=obj, active_object=obj, selected_objects=[obj]):
        bpy.ops.mesh.customdata_custom_splitnormals_clear()


def textured(material):
    return material.use_nodes and any(n.type == 'TEX_IMAGE' for n in material.node_tree.nodes)


def principled(material):
    if not material.use_nodes:
        return None
    return next((n for n in material.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)


def to_srgb(c):
    return c * 12.92 if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055


def classify(name, rgb, metal, rough):
    """What a plain material looks like, from its name and colour."""
    n = name.lower()
    h, s, v = colorsys.rgb_to_hsv(*rgb)
    h *= 360
    if any(w in n for w in ('rubber', 'tyre', 'tire')):
        return 'rubber'
    if any(w in n for w in ('concrete', 'cement')):
        return 'concrete'
    if any(w in n for w in ('wood', 'timber', 'lumber', 'plywood')):
        return 'timber'
    if any(w in n for w in ('steel', 'metal', 'iron', 'chrome', 'alumin')) or metal >= 0.5:
        return 'steel'
    if v < 0.16 and s < 0.35:
        return 'rubber' if rough >= 0.75 else 'black paint'
    if s < 0.12 and 0.45 <= v and rough >= 0.85:
        return 'concrete'
    if 15 <= h <= 48 and 0.25 <= s <= 0.75 and 0.25 <= v <= 0.85 and rough >= 0.6:
        return 'timber'
    if s >= 0.35 and v >= 0.3:
        return 'paint'
    return None


# Roughness ranges by look: (lowest, highest). Values outside are pulled in; metalness is left as
# the builder set it (the app lights with a sky and a sun, no reflections, so more metal = darker).
ROUGHNESS = {
    'steel': (0.35, 0.55),
    'paint': (0.38, 0.55),
    'black paint': (0.45, 0.65),
    'rubber': (0.85, 0.95),
    'concrete': (0.9, 0.97),
    'timber': (0.7, 0.85),
}


def touch_up_materials(report):
    for m in bpy.data.materials:
        node = principled(m)
        if not node or textured(m):
            continue
        emission = node.inputs.get('Emission Strength')
        emission_color = node.inputs.get('Emission Color') or node.inputs.get('Emission')
        glowing = emission and emission.default_value > 0 and emission_color and max(emission_color.default_value[:3]) > 0
        if glowing or node.inputs['Alpha'].default_value < 1 or node.inputs['Base Color'].is_linked:
            continue
        rgb = [to_srgb(c) for c in node.inputs['Base Color'].default_value[:3]]
        metal = node.inputs['Metallic'].default_value
        rough = node.inputs['Roughness'].default_value
        look = classify(m.name, rgb, metal, rough)
        if not look:
            continue
        lo, hi = ROUGHNESS[look]
        new = min(max(rough, lo), hi)
        if abs(new - rough) > 0.005:
            node.inputs['Roughness'].default_value = new
            report['materials'].append({'name': m.name, 'look': look, 'roughness': [round(rough, 3), round(new, 3)]})


def normal_mapped():
    """Whether any material has a normal map: its tangents are written, as the downloaded files
    have them, so the map shades as it did."""
    return any(m.use_nodes and any(n.type == 'NORMAL_MAP' for n in m.node_tree.nodes) for m in bpy.data.materials)


def drop_unused_uvs(obj):
    mesh = obj.data
    if any(m and textured(m) for m in mesh.materials):
        return
    while mesh.uv_layers:
        mesh.uv_layers.remove(mesh.uv_layers[0])


def main():
    a = parse()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=a.input)
    report = {'input': a.input, 'light': a.light, 'meshes': [], 'materials': []}
    objects, seen = [], set()
    for obj in bpy.context.scene.objects:
        if obj.type == 'MESH' and obj.data.name not in seen:
            seen.add(obj.data.name)
            objects.append(obj)
    touch_up_meshes(objects, a, report)
    if not a.light:
        for obj in objects:
            drop_unused_uvs(obj)
    if not a.no_materials:
        touch_up_materials(report)
    bpy.ops.export_scene.gltf(
        filepath=a.output, export_format='GLB', export_apply=True, export_yup=True,
        export_texcoords=True, export_normals=True, export_tangents=normal_mapped(),
        export_materials='EXPORT', export_extras=False, export_cameras=False, export_lights=False,
        export_animations=False, export_skins=False, export_morph=False,
        export_vertex_color='NONE', export_image_format='AUTO')
    tri = [sum(m['triangles'][i] for m in report['meshes']) for i in (0, 1)]
    report['triangles'] = tri
    print(f"{a.input} -> {a.output}: {len(report['meshes'])} meshes, triangles {tri[0]} -> {tri[1]}, "
          f"{sum(m['bevelled_edges'] for m in report['meshes'])} edges bevelled, "
          f"{len(report['materials'])} materials adjusted", file=sys.stderr)
    if a.report:
        with open(a.report, 'w') as f:
            json.dump(report, f, indent=1)


if __name__ == '__main__':
    main()

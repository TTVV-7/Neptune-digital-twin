"""Sculpted things that wear a painting: a soft solid (sculpt.py) turned to a mesh, with a picture worked out in
numpy laid on it. Nothing here is a photo: every picture is drawn from its own numbers.
Pack these with  node scripts/pack-ride-art.mjs --textures --light  (the picture is kept, as WebP)."""
import os
import tempfile

import bpy
import numpy as np
from lib import g, link, smooth, srgb  # noqa: F401
from mason import shade
from sculpt import cutdown, net


def rgb(h):
    return np.array([(h >> s) & 255 for s in (16, 8, 0)], float) / 255


def blur(a, r):
    """Softened by r pixels (a box, three times over)."""
    r = int(round(r))
    if r < 1:
        return a
    for _ in range(3):
        for axis in (0, 1):
            pad = [(0, 0)] * a.ndim
            pad[axis] = (r + 1, r)
            c = np.cumsum(np.pad(a, pad, mode="edge"), axis=axis)
            n = a.shape[axis]
            hi, lo = [slice(None)] * a.ndim, [slice(None)] * a.ndim
            hi[axis], lo[axis] = slice(2 * r + 1, 2 * r + 1 + n), slice(0, n)
            a = (c[tuple(hi)] - c[tuple(lo)]) / (2 * r + 1)
    return a


def noise(shape, sy, sx, rnd):
    """Smooth noise, -1 to 1, its blobs about sy by sx pixels."""
    h, w = int(shape[0] / sy) + 3, int(shape[1] / sx) + 3
    a = rnd.uniform(-1, 1, (h, w))
    y, x = np.arange(shape[0]) / sy, np.arange(shape[1]) / sx
    i, j = y.astype(int), x.astype(int)
    f, k = (y - i)[:, None], (x - j)[None]
    f, k = f * f * (3 - 2 * f), k * k * (3 - 2 * k)
    A = a[i][:, j] * (1 - k) + a[i][:, j + 1] * k
    B = a[i + 1][:, j] * (1 - k) + a[i + 1][:, j + 1] * k
    return A * (1 - f) + B * f


def picture(name, colours, rough=0.8, metal=0.0):
    """A material that wears an RGB picture (rows from the top, 0 to 1)."""
    h, w = colours.shape[:2]
    img = bpy.data.images.new(name, w, h)
    px = np.ones((h, w, 4), np.float32)
    px[..., :3] = np.clip(colours, 0, 1)[::-1]
    img.pixels.foreach_set(px.ravel())
    img.filepath_raw = os.path.join(tempfile.mkdtemp(), name + ".png")
    img.file_format = "PNG"
    img.save()
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    t = m.node_tree.nodes.new("ShaderNodeTexImage")
    t.image = img
    m.node_tree.links.new(t.outputs["Color"], b.inputs["Base Color"])
    return m


def solid(name, points, faces, material, uv=None, angle=60):
    """A mesh of corners in the game's frame; uv( points ) -> (n, 2), v up."""
    me = bpy.data.meshes.new(name)
    me.from_pydata([g(*p) for p in points], [], faces)
    me.materials.append(material)
    if uv is not None:
        at = uv(np.array(points, float))
        lay = me.uv_layers.new(name="UVMap")
        idx = np.empty(len(me.loops), int)
        me.loops.foreach_get("vertex_index", idx)
        lay.data.foreach_set("uv", at[idx].astype(np.float32).ravel())
    o = link(bpy.data.objects.new(name, me))
    smooth(o, angle)
    return o


def carve(name, field, low, high, cell, triangles, material, uv=None, angle=60, move=None):
    points, faces = net(field, low, high, cell)
    points, faces = cutdown(points, faces, triangles)
    points = np.array(points)
    at = uv(points) if uv else None
    if move:
        points = move(points)
    return solid(name, points, faces, material, (lambda _: at) if uv else None, angle)


def together(name, objects, reach=3.0, floor=0.5, rays=24):
    """One node of them all, its open and tucked-in places in its vertex colours."""
    from lib import join
    o = join(objects, name)
    shade(o, reach, floor, rays, True)
    return o


def look(path, target, size, views, width=640):
    """A quick picture of what's in the scene from each ( bearing, up ) in degrees, side by side files path-N.png."""
    import math
    from mathutils import Vector
    from lib import studio
    studio(target, size)
    s = bpy.context.scene
    s.cycles.samples = 24
    s.render.resolution_x = s.render.resolution_y = width
    cam = s.camera
    if cam is None:
        cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
        link(cam)
        s.camera = cam
    cam.data.lens = 50
    t = g(*target)
    for i, (a, up) in enumerate(views):
        a, up = math.radians(a), math.radians(up)
        d = Vector((math.sin(a) * math.cos(up), -math.cos(a) * math.cos(up), math.sin(up)))
        cam.location = t + d * size * 1.75
        cam.rotation_euler = (t - cam.location).to_track_quat("-Z", "Y").to_euler()
        s.render.filepath = "%s-%d.png" % (path, i)
        bpy.ops.render.render(write_still=True)

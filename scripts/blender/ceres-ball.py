"""The giant ball you push round Ceres (src/drive-app/ball-roll.js), made in Blender.

    ~/bl/bin/python scripts/blender/ceres-ball.py OUT_DIR [--no-renders]

Writes OUT_DIR/ceres-ball.glb (one node, 'ball', centred on its middle, RADIUS m, with baked
colour, roughness, normal and glow maps) and preview renders. Pack it for the game with
node scripts/pack-ceres-ball.mjs OUT_DIR/ceres-ball.glb.

Our own look: eight glossy off-white polymer panels with a fine hex pebble, three raised rubber
ribs round it at right angles (so its roll reads from any side) with a chevron tread, six recessed
teal lights in gunmetal bezels where they cross, an embossed ring on each panel, and wear: grey
Ceres dust in the seams and pebble, scuffs and scratches on the panels, chipped rib edges.

(Since 2026-12-18, Tom: "make the ball a little bit more realistic looking". The first version was
plain coloured parts with no surface detail.)

How: one cube-sphere mesh, its six faces each a tile of one texture atlas, so every texel's point
on the ball is known exactly. Every map is worked out from that point in numpy (3D noise, so no
seams), and the big shapes (ribs, bezels, lenses, the panels' bulge) also move the mesh's vertices
with soft edges; the crisp edges and small detail are in the normal map.
"""
import math
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
from lib import export, reset, shoot, studio  # noqa: E402

RADIUS = 2.6
OUT = sys.argv[-1] if len(sys.argv) > 1 and not sys.argv[-1].startswith("--") and not sys.argv[-1].endswith(".py") else "."
if "--no-renders" in sys.argv and len(sys.argv) > 2:
    OUT = [a for a in sys.argv[1:] if not a.startswith("--") and not a.endswith(".py")][0]
GRID = 56  # quads along each cube face's edge
TILE = 640  # texels along each face's tile (the atlas is 3 x 2 tiles)
PAD = 8  # texels of gutter round each tile

# The six faces: (out, u, v) axes.
FACES = [
    ((1, 0, 0), (0, 1, 0), (0, 0, 1)),
    ((-1, 0, 0), (0, -1, 0), (0, 0, 1)),
    ((0, 1, 0), (-1, 0, 0), (0, 0, 1)),
    ((0, -1, 0), (1, 0, 0), (0, 0, 1)),
    ((0, 0, 1), (1, 0, 0), (0, 1, 0)),
    ((0, 0, -1), (1, 0, 0), (0, -1, 0)),
]


def face_point(f, s, t):
    """Face f's grid point (s, t in -1..1, a little past it for the gutter) on the unit sphere."""
    n, u, v = (np.array(a, float) for a in FACES[f])
    a = np.tan(np.asarray(s) * math.pi / 4)[..., None]
    b = np.tan(np.asarray(t) * math.pi / 4)[..., None]
    c = n + a * u + b * v
    return c / np.linalg.norm(c, axis=-1, keepdims=True)


def tile_uv(f, s, t):
    col, row = f % 3, f // 3
    inner = (TILE - 2 * PAD) / TILE
    return ((col + PAD / TILE + (s + 1) / 2 * inner) / 3, (row + PAD / TILE + (t + 1) / 2 * inner) / 2)


# --- noise -------------------------------------------------------------------

def _hash(ix, iy, iz, seed):
    h = (ix * 73856093) ^ (iy * 19349663) ^ (iz * 83492791) ^ (seed * 2654435761)
    h = h.astype(np.uint64) & np.uint64(0xFFFFFFFF)
    h = (h ^ (h >> np.uint64(13))) * np.uint64(1274126177) & np.uint64(0xFFFFFFFF)
    h = h ^ (h >> np.uint64(16))
    return (h & np.uint64(0xFFFF)).astype(np.float64) / 65535.0


def noise(p, seed=0):
    """Smooth value noise, 0..1, of points p (..., 3)."""
    q = np.floor(p)
    f = p - q
    f = f * f * (3 - 2 * f)
    i = q.astype(np.int64)
    out = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                w = (f[..., 0] if dx else 1 - f[..., 0]) * (f[..., 1] if dy else 1 - f[..., 1]) * (f[..., 2] if dz else 1 - f[..., 2])
                out = out + w * _hash(i[..., 0] + dx, i[..., 1] + dy, i[..., 2] + dz, seed)
    return out


def fbm(p, octaves=4, seed=0):
    total, amp, norm = 0, 1.0, 0
    for o in range(octaves):
        total = total + amp * noise(p * (2 ** o), seed + o * 31)
        norm += amp
        amp *= 0.5
    return total / norm


def smooth(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


# --- the ball's surface, as functions of the point p (unit vectors, ..., 3) ----

RIB = 0.13  # half the rib's width (m)
LENS = 0.25
BEZEL = 0.40
RING = (0.72, 0.80)


def parts(p):
    """Measures every map and height is made from."""
    a = np.abs(p)
    k = np.argmin(a, axis=-1)  # the nearest rib's axis
    rib = np.take_along_axis(a, k[..., None], -1)[..., 0] * RADIUS  # metres from its middle line
    # Along that rib (m): the angle round it of the other two axes.
    o1 = np.take_along_axis(p, ((k + 1) % 3)[..., None], -1)[..., 0]
    o2 = np.take_along_axis(p, ((k + 2) % 3)[..., None], -1)[..., 0]
    along = np.arctan2(o2, o1) * RADIUS
    across = np.take_along_axis(p, k[..., None], -1)[..., 0] * RADIUS
    stud = np.arccos(np.clip(a.max(axis=-1), -1, 1)) * RADIUS  # m from the nearest crossing
    sign = np.where(p >= 0, 1.0, -1.0)
    centre = sign / math.sqrt(3)
    panel = np.arccos(np.clip((p * centre).sum(-1), -1, 1)) * RADIUS  # m from its panel's middle
    inner = a.min(axis=-1)
    # The panel's own flat frame (for the hex pebble): gnomonic, metres.
    e1 = np.stack([sign[..., 0], -sign[..., 1], np.zeros_like(p[..., 0])], -1) / math.sqrt(2)
    e2 = np.cross(centre, e1)
    d = (p * centre).sum(-1)
    q1 = (p * e1).sum(-1) / d * RADIUS
    q2 = (p * e2).sum(-1) / d * RADIUS
    panel_id = ((sign[..., 0] > 0) * 1 + (sign[..., 1] > 0) * 2 + (sign[..., 2] > 0) * 4)
    return dict(rib=rib, along=along, across=across, stud=stud, panel=panel, inner=inner, q1=q1, q2=q2, panel_id=panel_id)


def hexes(q1, q2, size=0.075):
    """Metres from the middle of the nearest hex cell of a hex grid `size` across."""
    w = size
    h = size * math.sqrt(3) / 2
    best = None
    for off in (0.0, 0.5):
        gx = (q1 / w) - off
        gy = (q2 / (2 * h)) - off
        cx = (np.round(gx) + off) * w
        cy = (np.round(gy) + off) * 2 * h
        dist = np.hypot(q1 - cx, q2 - cy)
        best = dist if best is None else np.minimum(best, dist)
    return best


def regions(m, edge=0.012):
    """Each part's share at the point (0..1), edges `edge` m soft."""
    lens = 1 - smooth(LENS - edge, LENS, m["stud"])
    bezel = (1 - smooth(BEZEL - edge, BEZEL, m["stud"])) * (1 - lens)
    rib = (1 - smooth(RIB - edge, RIB, m["rib"])) * (1 - lens - bezel)
    ring = smooth(RING[0] - edge, RING[0], m["panel"]) * (1 - smooth(RING[1] - edge, RING[1], m["panel"])) * (1 - rib - bezel - lens)
    panel = np.clip(1 - lens - bezel - rib - ring, 0, 1)
    return dict(lens=lens, bezel=bezel, rib=rib, ring=ring, panel=panel)


def height(m, edge=0.012, detail=True):
    """Height over the sphere (m): with soft edges (`edge` wide) and no detail, the mesh's; crisp,
    with every groove, the true surface."""
    r = regions(m, edge)
    h = 0.045 * np.minimum(1, m["inner"] / 0.45)  # the panels bulge a little
    h = h + r["rib"] * 0.09
    lens_dome = 0.05 + 0.02 * (1 - (m["stud"] / LENS) ** 2)
    h = h * (1 - r["lens"] - r["bezel"]) + r["bezel"] * 0.13 + r["lens"] * lens_dome
    h = h + r["ring"] * 0.014
    if not detail:
        return h
    # A seam groove where panel meets rib, and one round each lens.
    seam = 1 - smooth(0.0, 0.012, np.abs(m["rib"] - RIB - 0.012))
    h = h - seam * 0.012 * (1 - smooth(BEZEL, BEZEL + 0.05, m["stud"]))
    h = h - (1 - smooth(0.0, 0.01, np.abs(m["stud"] - LENS - 0.008))) * 0.02
    # The rib's chevron tread: grooves across it every 16 cm, away from the crossings.
    chevron = m["along"] + 0.7 * np.abs(m["across"])
    groove = smooth(0.08, 0.1, np.abs((chevron / 0.16) % 1 - 0.5) * 0.16 * 2 / 0.16 * 0.16)
    tread = (1 - smooth(RIB - 0.035, RIB - 0.02, m["rib"])) * smooth(BEZEL + 0.05, BEZEL + 0.15, m["stud"])
    h = h - r["rib"] * tread * (1 - groove) * 0.014
    # The panels' hex pebble (none on the plate inside the ring, nor near the ribs).
    cell = hexes(m["q1"], m["q2"])
    dimple = (1 - smooth(0.012, 0.032, cell)) * smooth(RIB + 0.05, RIB + 0.09, m["rib"]) * smooth(RING[0] - 0.02, RING[0], m["panel"])
    h = h - r["panel"] * dimple * 0.004
    return h, dict(seam=seam, groove=(1 - groove) * tread * r["rib"], dimple=dimple, cell=cell, regions=r)


def mesh_height(p):
    return height(parts(p), edge=0.06, detail=False)


# --- the maps ------------------------------------------------------------------

def bake_tile(f):
    """Colour (linear), roughness, normal (tangent space) and glow of face f's tile."""
    pix = (np.arange(TILE) + 0.5)
    inner = TILE - 2 * PAD
    s = (pix - PAD) / inner * 2 - 1
    S, T = np.meshgrid(s, s)  # rows go up v (t)
    p = face_point(f, S, T)
    m = parts(p)
    h, bits = height(m)
    r = bits["regions"]
    # Tangents: along u and v on the sphere.
    step = 0.004 / RADIUS * 2
    pu = face_point(f, S + step, T) - face_point(f, S - step, T)
    pv = face_point(f, S, T + step) - face_point(f, S, T - step)
    tu = pu / np.linalg.norm(pu, axis=-1, keepdims=True)
    tv = pv / np.linalg.norm(pv, axis=-1, keepdims=True)
    e = 0.004  # m

    def at(q):
        q = q / np.linalg.norm(q, axis=-1, keepdims=True)
        mm = parts(q)
        return height(mm)[0] - height(mm, edge=0.06, detail=False)

    du = (at(p + tu * e / RADIUS) - at(p - tu * e / RADIUS)) / (2 * e)
    dv = (at(p + tv * e / RADIUS) - at(p - tv * e / RADIUS)) / (2 * e)
    # Micro texture: orange peel on the panels, grain on the rubber.
    peel = (fbm(p * 400, 2, 5) - 0.5) * 0.25 * r["panel"] + (fbm(p * 900, 2, 9) - 0.5) * 0.6 * r["rib"]
    du = du + (fbm(p * 400 + 0.37, 2, 5) - 0.5) * 0.25 * r["panel"] + peel * 0.2
    dv = dv + (fbm(p * 400 + 1.91, 2, 5) - 0.5) * 0.25 * r["panel"] + (fbm(p * 900 + 3.1, 2, 9) - 0.5) * 0.6 * r["rib"]
    normal = np.stack([-du, -dv, np.ones_like(du)], -1)
    normal /= np.linalg.norm(normal, axis=-1, keepdims=True)

    # Colour.
    tint = 1 + (np.sin(m["panel_id"] * 2.3) * 0.015)[..., None]
    panel_c = np.array([0.80, 0.83, 0.85]) * tint
    rib_c = np.array([0.028, 0.032, 0.038])
    ring_c = np.array([0.045, 0.05, 0.058])
    bezel_c = np.array([0.10, 0.108, 0.118])
    lens_c = np.array([0.02, 0.08, 0.07])
    c = (r["panel"][..., None] * panel_c + r["rib"][..., None] * rib_c + r["ring"][..., None] * ring_c
         + r["bezel"][..., None] * bezel_c + r["lens"][..., None] * lens_c)
    rough = r["panel"] * 0.26 + r["rib"] * 0.86 + r["ring"] * 0.55 + r["bezel"] * 0.42 + r["lens"] * 0.12
    # Wear: Ceres dust (a cool grey) in the seams, the tread and the pebble; smudges and scuffs on
    # the panels, chipped and paler rib edges, all made up of 3D noise so they've no seams.
    dust_c = np.array([0.30, 0.30, 0.29])
    dust = np.clip(bits["seam"] * 0.8 + bits["groove"] * 0.55 + r["panel"] * bits["dimple"] * 0.35, 0, 1)
    dust = dust * (0.55 + 0.45 * fbm(p * 30, 3, 21))
    smudge = smooth(0.52, 0.75, fbm(p * 6, 4, 33)) * 0.45 * r["panel"]
    smudge = smudge * (0.6 + 0.4 * (1 - smooth(RIB, RIB + 0.4, m["rib"])))
    dust = np.clip(dust + smudge, 0, 0.9)
    c = c * (1 - dust[..., None]) + dust_c * dust[..., None]
    rough = rough * (1 - dust) + 0.75 * dust
    # Scratches: thin streaks, each set stretched along its own way.
    scratch = 0
    for i, way in enumerate([(1, 0.08, 0.3), (0.2, 1, 0.08), (0.08, 0.3, 1), (0.7, 0.7, 0.1)]):
        sq = p * np.array(way) * np.array([3.0, 3.0, 3.0]) + p * 140 * (1 - np.array(way))
        line = 1 - smooth(0.0, 0.035, np.abs(fbm(sq, 2, 50 + i) - 0.5))
        scratch = np.maximum(scratch, line * smooth(0.55, 0.7, fbm(p * 4 + i, 2, 60 + i)))
    scratch = scratch * r["panel"] * 0.55
    c = c * (1 - scratch[..., None] * 0.35)
    rough = rough + scratch * 0.3
    chip = smooth(0.6, 0.7, fbm(p * 45, 3, 77)) * r["rib"] * (1 - smooth(RIB - 0.04, RIB - 0.01, RIB - m["rib"]))
    chip = np.maximum(chip, smooth(0.7, 0.78, fbm(p * 70, 2, 88)) * r["rib"] * 0.6)
    c = c * (1 - chip[..., None]) + np.array([0.11, 0.11, 0.115]) * chip[..., None]
    # A little grime round each bezel.
    grime = (1 - smooth(BEZEL, BEZEL + 0.25, m["stud"])) * (1 - r["bezel"] - r["lens"]) * 0.5
    c = c * (1 - grime[..., None] * 0.5)
    # Glow: the lens, brightest in the middle, its hex cells showing.
    cells = smooth(0.006, 0.014, hexes(m["q1"] * 0 + m["along"], m["across"], size=0.05))
    glow = r["lens"] * (0.55 + 0.45 * (1 - (m["stud"] / LENS) ** 2)) * (0.75 + 0.25 * cells)
    glow_c = np.array([0.12, 0.95, 0.80])[None, None, :] * glow[..., None]
    return c, np.clip(rough, 0.05, 1), normal, glow_c


def make_image(name, rgb, srgb=True):
    h, w = rgb.shape[:2]
    img = bpy.data.images.new(name, w, h, alpha=False, float_buffer=False)
    img.colorspace_settings.name = "sRGB" if srgb else "Non-Color"
    data = np.ones((h, w, 4), np.float32)
    v = np.clip(rgb, 0, 1)
    if srgb:
        v = np.where(v <= 0.0031308, v * 12.92, 1.055 * np.power(v, 1 / 2.4) - 0.055)
    data[..., :3] = v
    img.pixels.foreach_set(data.ravel())
    img.file_format = "PNG"
    img.pack()
    return img


def maps():
    W, H = TILE * 3, TILE * 2
    colour = np.zeros((H, W, 3))
    orm = np.ones((H, W, 3))
    nrm = np.zeros((H, W, 3))
    glow = np.zeros((H, W, 3))
    for f in range(6):
        c, r, n, g = bake_tile(f)
        col, row = f % 3, f // 3
        ys, xs = slice(row * TILE, (row + 1) * TILE), slice(col * TILE, (col + 1) * TILE)
        colour[ys, xs] = c
        orm[ys, xs, 1] = r
        orm[ys, xs, 2] = 0
        nrm[ys, xs] = n * 0.5 + 0.5
        glow[ys, xs] = g
        print("tile", f, "done", flush=True)
    return (make_image("ball_colour", colour), make_image("ball_orm", orm, False),
            make_image("ball_normal", nrm, False), make_image("ball_glow", glow))


# --- the mesh ------------------------------------------------------------------

def build():
    verts, faces, uvs = [], [], []
    g = np.linspace(-1, 1, GRID + 1)
    for f in range(6):
        S, T = np.meshgrid(g, g)
        p = face_point(f, S, T)
        r = RADIUS + mesh_height(p)
        pts = p * r[..., None]
        base = len(verts)
        verts.extend(map(tuple, pts.reshape(-1, 3)))
        U, V = tile_uv(f, S, T)
        uvs.extend(zip(U.ravel(), V.ravel()))
        for j in range(GRID):
            for i in range(GRID):
                a = base + j * (GRID + 1) + i
                faces.append((a, a + 1, a + GRID + 2, a + GRID + 1))
    me = bpy.data.meshes.new("ball")
    me.from_pydata(verts, [], faces)
    uv = me.uv_layers.new(name="UVMap")
    for poly in me.polygons:
        for li in poly.loop_indices:
            uv.data[li].uv = uvs[me.loops[li].vertex_index]
    me.update()
    obj = bpy.data.objects.new("ball", me)
    bpy.context.scene.collection.objects.link(obj)
    # One surface: the faces' shared edges welded (each loop keeps its own tile's UV).
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.remove_doubles(threshold=0.0005)
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    for poly in me.polygons:
        poly.use_smooth = True
    return obj


def material(images):
    colour, orm, nrm, glow = images
    m = bpy.data.materials.new("ball")
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]

    def tex(img):
        n = nt.nodes.new("ShaderNodeTexImage")
        n.image = img
        return n

    nt.links.new(tex(colour).outputs["Color"], b.inputs["Base Color"])
    sep = nt.nodes.new("ShaderNodeSeparateColor")
    o = tex(orm)
    nt.links.new(o.outputs["Color"], sep.inputs["Color"])
    nt.links.new(sep.outputs["Green"], b.inputs["Roughness"])
    nt.links.new(sep.outputs["Blue"], b.inputs["Metallic"])
    nm = nt.nodes.new("ShaderNodeNormalMap")
    nt.links.new(tex(nrm).outputs["Color"], nm.inputs["Color"])
    nt.links.new(nm.outputs["Normal"], b.inputs["Normal"])
    nt.links.new(tex(glow).outputs["Color"], b.inputs["Emission Color"])
    b.inputs["Emission Strength"].default_value = 2.5
    return m


reset()
ball = build()
ball.data.materials.append(material(maps()))
os.makedirs(OUT, exist_ok=True)
export(os.path.join(OUT, "ceres-ball.glb"), [ball])

if "--no-renders" not in sys.argv:
    cam = studio(target=(0, RADIUS, 0), size=8)
    bpy.context.scene.cycles.samples = 64
    ball.location = (0, 0, RADIUS)
    ball.rotation_euler = (0.35, 0.2, 0.6)
    shoot(cam, os.path.join(OUT, "ball-render.png"), eye=(7, 4.2, 9), target=(0, RADIUS, 0), lens=45)
    shoot(cam, os.path.join(OUT, "ball-close.png"), eye=(3.2, 2.4, 4.4), target=(0.6, RADIUS + 0.6, 0.5), lens=55)

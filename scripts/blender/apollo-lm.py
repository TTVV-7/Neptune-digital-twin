"""The Apollo Lunar Module's descent stage (src/drive-app/hardware.js's apolloDescentStage, left at
all six Apollo landing sites), modelled in Blender to the code's sizes: an eight-sided body 4.2 m
across from y = 1.48 to 3.13, its bays in crinkled gold foil and the corners where the legs meet in
black, the deck over it, a black skirt and the engine's bell under it; four legs on the diagonals
reaching 9.4 m across the pads, each a foil-wrapped strut with its shock absorber, two side struts
and a deployment truss, on a dished pad; the ladder down the front-left leg to the porch, with the
plaque on it. Front toward -z.

    python scripts/blender/apollo-lm.py OUT_DIR
    node scripts/pack-ride-art.mjs OUT_DIR/apollo-lm.glb

Node: body.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import bake_ao, box, cylinder, export, g, lathe, link, mat, node, reset, shoot, studio, tube
import bmesh
import bpy

OUT = sys.argv[-1]
reset()
random.seed(7)

GOLD = mat("gold-foil", 0xd9a640, 0.32, 0.7)
AMBER = mat("amber-foil", 0xc47a24, 0.35, 0.65)
BLACK = mat("black-foil", 0x2a2b30, 0.55, 0.3)
SILVER = mat("silver", 0xc9cdd4, 0.35, 0.75)
GREY = mat("grey", 0x7c8088, 0.5, 0.4)
DARK = mat("dark", 0x34363b, 0.55, 0.4)
WHITE = mat("white", 0xe9e9e4, 0.6, 0.05)

R = 2.1 / math.cos(math.pi / 8)  # the octagon's corner radius, its faces 2.1 from the middle
Y0, Y1 = 1.475, 3.125


def crinkled(corners, material, cuts=10, depth=0.035, name="foil"):
    """A quad (four game points, in order) cut into a grid and pushed in and out along its normal at
    random, as foil wrapped round a frame is."""
    bm = bmesh.new()
    vs = [bm.verts.new(g(*p)) for p in corners]
    f = bm.faces.new(vs)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=cuts, use_grid_fill=True)
    bm.normal_update()
    n = f.normal.copy() if f.is_valid else None
    bm.faces.ensure_lookup_table()
    normal = bm.faces[0].normal.copy()
    edge_verts = set()
    for e in bm.edges:
        if e.is_boundary:
            edge_verts.update(e.verts)
    for v in bm.verts:
        if v in edge_verts:
            continue
        v.co += normal * (random.uniform(-1, 1) * depth)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    o = link(bpy.data.objects.new(name, me))
    me.materials.append(material)
    return o


def corner(k, y):
    a = math.radians(22.5 + 45 * k)
    return (R * math.cos(a), y, R * math.sin(a))


parts = []
# The body's eight sides: the four bays (facing the axes) in foil, gold and amber in turn; the
# corners (facing the diagonals, where the legs meet it) in black.
for k in range(8):
    a, b = corner(k, Y0), corner(k + 1, Y0)
    A, B = corner(k, Y1), corner(k + 1, Y1)
    diagonal = k % 2 == 0
    material = BLACK if diagonal else (GOLD if k in (1, 5) else AMBER)
    parts.append(crinkled([a, b, B, A], material, cuts=6 if diagonal else 12, depth=0.02 if diagonal else 0.045))
# Its underside and the deck over it (the ascent stage's posts and a few packages on it).
bm = bmesh.new()
for y, flip in ((Y0, True), (Y1, False)):
    vs = [bm.verts.new(g(*corner(k, y))) for k in range(8)]
    bm.faces.new(vs[::-1] if flip else vs)
me = bpy.data.meshes.new("caps")
bm.to_mesh(me)
caps = link(bpy.data.objects.new("caps", me))
me.materials.append(DARK)
parts.append(caps)
deck = cylinder(R * 0.99, 0.06, (0, Y1 + 0.03, 0), SILVER, axis="Y", verts=8)
deck.rotation_euler = (0, 0, math.radians(22.5))
bpy.context.view_layer.objects.active = deck
bpy.ops.object.transform_apply(rotation=True)
parts.append(deck)
for k in range(4):
    a = math.radians(45 + 90 * k)
    parts.append(box((0.22, 0.28, 0.22), (math.cos(a) * 1.25, Y1 + 0.17, math.sin(a) * 1.25), SILVER, bevel=0.03))
parts.append(box((1.1, 0.35, 0.8), (0.5, Y1 + 0.2, 0.6), AMBER, bevel=0.05))
parts.append(box((0.7, 0.25, 0.6), (-0.7, Y1 + 0.15, 0.4), WHITE, bevel=0.04))
parts.append(cylinder(0.32, 0.5, (-0.4, Y1 + 0.28, -0.8), GREY, axis="Y", verts=20))
# A band of silver along the top and foot of the sides.
for y in (Y0 + 0.04, Y1 - 0.04):
    ring = cylinder(R * 1.005, 0.08, (0, y, 0), SILVER, axis="Y", verts=8)
    ring.rotation_euler = (0, 0, math.radians(22.5))
    bpy.context.view_layer.objects.active = ring
    bpy.ops.object.transform_apply(rotation=True)
    parts.append(ring)
# The skirt under it and the engine's bell.
skirt = cylinder(1.9, 0.25, (0, 1.36, 0), BLACK, axis="Y", verts=8)
skirt.rotation_euler = (0, 0, math.radians(22.5))
bpy.context.view_layer.objects.active = skirt
bpy.ops.object.transform_apply(rotation=True)
parts.append(skirt)
parts.append(lathe([(0.34, 1.32), (0.36, 1.2), (0.46, 0.95), (0.62, 0.62), (0.76, 0.4), (0.73, 0.4), (0.59, 0.63), (0.43, 0.96), (0.32, 1.22)], GREY, 40, "bell", axis="Y"))
parts.append(lathe([(0.0, 1.3), (0.3, 1.3)], DARK, 24, "throat", axis="Y"))

# The legs, on the diagonals.
S = math.sqrt(0.5)
for sx, sz in ((1, 1), (1, -1), (-1, 1), (-1, -1)):
    top = (sx * 1.85 * S, 2.6, sz * 1.85 * S)
    foot = (sx * 4.7 * S, 0.3, sz * 4.7 * S)
    knee = tuple(top[i] + (foot[i] - top[i]) * 0.55 for i in range(3))
    # The main strut: foil-wrapped above, the shock absorber's bright piston below.
    parts.append(tube(top, knee, 0.085, GOLD))
    parts.append(tube(knee, foot, 0.055, SILVER))
    parts.append(tube(tuple(knee[i] + (foot[i] - knee[i]) * -0.02 for i in range(3)), tuple(knee[i] + (foot[i] - knee[i]) * 0.06 for i in range(3)), 0.1, DARK))
    # The footpad: a shallow dish, and its probe (bent back, as they were).
    pad = lathe([(0.0, 0.0), (0.3, 0.02), (0.44, 0.07), (0.47, 0.14), (0.42, 0.16), (0.0, 0.16)], SILVER, 32, "pad", axis="Y")
    for v in pad.data.vertices:
        v.co.x += foot[0]
        v.co.y -= foot[2]
    pad.data.update()
    parts.append(pad)
    parts.append(tube((foot[0], 0.22, foot[2]), foot, 0.05, SILVER))
    # Two side struts from below the knee back up to the body's foot, either side of the leg.
    side = (-sz, 0, sx)
    for t in (-1, 1):
        base = (sx * 1.5 * S + side[0] * t * 0.85, Y0 + 0.05, sz * 1.5 * S + side[2] * t * 0.85)
        parts.append(tube(base, knee, 0.035, GOLD))
    # The deployment truss: from the body's foot under the leg out to the knee.
    parts.append(tube((sx * 1.2 * S, 1.3, sz * 1.2 * S), knee, 0.03, SILVER))
    parts.append(tube((sx * 1.2 * S, 1.3, sz * 1.2 * S), (sx * 1.8 * S, Y0 + 0.02, sz * 1.8 * S), 0.03, SILVER))

# The ladder down the front-left leg to the porch, and the porch.
top = (-1.85 * S, 2.6, -1.85 * S)
foot = (-3.9 * S, 0.5, -3.9 * S)
for off in (-0.25, 0.25):
    o = (off * S, 0, -off * S)
    parts.append(tube((top[0] + o[0], top[1], top[2] + o[2]), (foot[0] + o[0], foot[1], foot[2] + o[2]), 0.025, SILVER))
for i in range(1, 9):
    t = i / 9
    at = tuple(top[k] + (foot[k] - top[k]) * t for k in range(3))
    parts.append(tube((at[0] - 0.18, at[1], at[2] + 0.18), (at[0] + 0.18, at[1], at[2] - 0.18), 0.018, SILVER))
porch = box((0.9, 0.05, 0.75), (-1.75 * S - 0.25, 2.7, -1.75 * S - 0.25), SILVER, bevel=0.01, rot=(0, math.pi / 4, 0))
parts.append(porch)
for off in (-0.42, 0.42):
    o = (off * S, 0, -off * S)
    base = (-2.0 * S + o[0], 2.72, -2.0 * S + o[2])
    parts.append(tube(base, (base[0], 3.35, base[2]), 0.015, SILVER))
    parts.append(tube((base[0], 3.35, base[2]), (base[0] + 0.45, 3.35, base[2] + 0.45), 0.015, SILVER))
# The plaque: "Here men from the planet Earth first set foot upon the Moon".
parts.append(box((0.23, 0.19, 0.012), (-1.62, 2.05, -1.62), SILVER, bevel=0.004, rot=(0, math.pi / 4, 0)))

nodes = [node("body", parts, angle=50)]
bake_ao(nodes, samples=64, floor=0.5, distance=0.8, ground_size=30)
export(os.path.join(OUT, "apollo-lm.glb"), nodes)

if os.environ.get("PREVIEW"):
    cam = studio()
    shoot(cam, os.path.join(OUT, "apollo-lm.png"), (-9, 4.5, -11), (0, 1.8, 0), lens=40)

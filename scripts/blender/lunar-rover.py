"""World Drive's lunar rover (src/drive-app/rides/rover.js), modelled in Blender: the same rover to the
same sizes (3.6 m long, 2.3 m wide, on y = 0, facing -z). An open tube frame with rounded side
panels, gold-foiled boxes whose foil is crinkled, a solar panel of cells, tubular seats with
webbing, the hand controller and console, and six wire-mesh wheels with titanium chevrons.

    python scripts/blender/lunar-rover.py OUT_DIR
    node scripts/pack-ride-art.mjs OUT_DIR/lunar-rover.glb

Nodes: body (all that's fixed: the Garage repaints its "paint"), wheel_front (all six, at the axle,
the outside toward +x), fender (over a wheel, riding with it), strut (from a right-hand wheel's
middle up to the frame; mirrored on the left), mast and dish (the antenna's, at its yoke: the dish
tilts), camera (its mast and head, at the head: it pans). The driver and the beacon are the game's
own.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import apply_mods, bake_ao, bent, box, cylinder, export, g, lathe, mat, node, reset, shoot, studio
import bpy
from mathutils import Matrix, Vector

OUT = sys.argv[-1]
reset()
random.seed(7)

AXLES = (-1.2, 0, 1.2)
TYRE = dict(radius=0.4, width=0.3, x=1.0)
DECK = 0.78
DISH_AT = (0.55, 1.55, -1.25)
CAMERA_AT = (-0.75, 1.62, 1.35)

PAINT = mat("paint", 0xeef1f4, 0.4, 0.1)
FOIL = mat("foil", 0xe0b34a, 0.28, 0.75)
SILVER = mat("silver", 0xc9ced4, 0.3, 0.8)
CHROME = mat("chrome", 0x9aa1a8, 0.25, 0.9)
DARK = mat("dark", 0x26292e, 0.6, 0.3)
BLACK = mat("black", 0x0e0f11, 0.55, 0.2)
WEB = mat("webbing", 0x2b2f36, 0.85)
CELLS = mat("cells", 0x1b2a55, 0.15, 0.6)
DISHM = mat("dish", 0xe8e2cf, 0.45, 0.4)
LENS = mat("lens", 0x0b1622, 0.05, 0.9)
MESH = mat("wire", 0x8f969d, 0.55, 0.7)
TITAN = mat("titanium", 0xb8bcc2, 0.35, 0.85)
RIM = mat("rim", 0xd5dbe1, 0.3, 0.7)
HEAD = mat("headlight", 0xf2f8ff, 0.2, emit=0xdfefff, strength=0.9)
TAIL = mat("taillight", 0xff2a2a, 0.3, emit=0xff1a1a, strength=0.8)
DIAL = mat("dial", 0x7fe8c4, 0.4, emit=0x3fd8a0, strength=0.8)


def crinkle(o, amount=0.008, cuts=2):
    """Foil crinkled: the box cut finer and each point nudged a little at random."""
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    m = o.modifiers.new("sub", "SUBSURF")
    m.subdivision_type = "SIMPLE"
    m.levels = cuts
    apply_mods(o)
    for v in o.data.vertices:
        v.co += Vector((random.uniform(-1, 1), random.uniform(-1, 1), random.uniform(-1, 1))) * amount
    o["soft"] = False
    return o


def tube(a, b, r, material):
    return bent([a, b], r, material, smooth=False)


parts = []
# --- the frame: rails down the sides, cross tubes, a nose bar and a tail bar, braced ---
for side in (-1, 1):
    parts.append(tube((side * 0.7, DECK - 0.1, -1.65), (side * 0.7, DECK - 0.1, 1.65), 0.045, CHROME))
    for z0, z1 in ((-1.65, -0.6), (-0.6, 0.6), (0.6, 1.65)):
        parts.append(tube((side * 0.7, DECK - 0.1, z0), (side * 0.7, DECK - 0.32, (z0 + z1) / 2), 0.022, CHROME))
        parts.append(tube((side * 0.7, DECK - 0.32, (z0 + z1) / 2), (side * 0.7, DECK - 0.1, z1), 0.022, CHROME))
    parts.append(tube((side * 0.7, DECK - 0.32, -1.6), (side * 0.7, DECK - 0.32, 1.6), 0.03, CHROME))
for z in (-1.65, -0.6, 0.6, 1.65):
    parts.append(tube((-0.7, DECK - 0.1, z), (0.7, DECK - 0.1, z), 0.035, DARK))
parts.append(bent([(-0.7, DECK - 0.1, -1.65), (-0.6, DECK - 0.05, -1.8), (0.6, DECK - 0.05, -1.8), (0.7, DECK - 0.1, -1.65)], 0.035, CHROME))
parts.append(bent([(-0.7, DECK - 0.1, 1.65), (-0.6, DECK - 0.05, 1.8), (0.6, DECK - 0.05, 1.8), (0.7, DECK - 0.1, 1.65)], 0.035, CHROME))

# --- the deck: its floor, rounded side panels, the front box under the dish (its lid in foil), the
# battery boxes behind the seats wrapped in foil, radiators on them, tool racks ---
parts.append(box((1.45, 0.05, 3.4), (0, DECK - 0.04, 0), PAINT, bevel=0.02))
for side in (-1, 1):
    parts.append(box((0.045, 0.3, 3.3), (side * 0.725, DECK - 0.15, 0), PAINT, bevel=0.02, segs=3))
    # Hand rails along the panels' tops.
    parts.append(bent([(side * 0.74, DECK + 0.02, -0.4), (side * 0.76, DECK + 0.2, -0.3), (side * 0.76, DECK + 0.2, 0.4), (side * 0.74, DECK + 0.02, 0.5)], 0.015, CHROME))
parts.append(box((1.3, 0.28, 0.75), (0, DECK + 0.14, -1.3), PAINT, bevel=0.03, segs=3))
parts.append(crinkle(box((1.24, 0.05, 0.7), (0, DECK + 0.3, -1.3), FOIL)))
for x in (-0.45, -0.15, 0.15, 0.45):
    parts.append(box((0.22, 0.14, 0.012), (x, DECK + 0.14, -1.678), SILVER, bevel=0.004))
parts.append(crinkle(box((1.3, 0.35, 0.6), (0, DECK + 0.18, 1.25), FOIL), 0.01))
parts.append(box((0.5, 0.2, 0.4), (-0.35, DECK + 0.45, 1.25), DARK, bevel=0.02))
for k in range(4):
    parts.append(box((0.42, 0.012, 0.07), (-0.35, DECK + 0.555, 1.1 + k * 0.1), SILVER))
for side in (-1, 1):
    parts.append(crinkle(box((0.08, 0.2, 0.5), (side * 0.64, DECK + 0.12, 0.7), FOIL), 0.005))
    parts.append(tube((side * 0.62, DECK + 0.23, 0.48), (side * 0.62, DECK + 0.23, 0.92), 0.008, CHROME))
# A sample bag and tongs on the left rack.
parts.append(box((0.12, 0.16, 0.1), (-0.55, DECK + 0.1, 0.95), mat("bag", 0xd8d2c0, 0.9), bevel=0.03))
parts.append(tube((-0.6, DECK + 0.05, 0.4), (-0.6, DECK + 0.6, 0.35), 0.01, CHROME))

# The solar panel over the battery boxes, tilted to the sun: cells in a silver frame, on a post.
panel_m = Matrix.Translation(g(0.15, DECK + 0.68, 1.3)) @ Matrix.Rotation(-0.25, 4, "X")
frame = box((1.5, 0.03, 0.9), (0, 0, 0), SILVER, bevel=0.01)
frame.data.transform(panel_m)
parts.append(frame)
for i in range(6):
    for j in range(4):
        c = box((0.235, 0.012, 0.2), (-0.625 + i * 0.25, 0.018, -0.315 + j * 0.21), CELLS, bevel=0.003)
        c.data.transform(panel_m)
        parts.append(c)
parts.append(tube((0.15, DECK + 0.35, 1.3), (0.15, DECK + 0.66, 1.3), 0.03, DARK))

# --- the seats: tube frames with webbing, and the hand controller and console between them ---
for x in (-0.4, 0.4):
    for side in (-1, 1):
        parts.append(bent([(x + side * 0.24, DECK + 0.02, -0.2), (x + side * 0.24, DECK + 0.2, -0.2), (x + side * 0.24, DECK + 0.2, 0.28), (x + side * 0.25, DECK + 0.76, 0.36)], 0.018, CHROME))
    for k in range(4):
        parts.append(box((0.46, 0.012, 0.09), (x, DECK + 0.21, -0.15 + k * 0.12), WEB, bevel=0.003))
    for k in range(4):
        parts.append(box((0.46, 0.09, 0.012), (x, DECK + 0.3 + k * 0.12, 0.3 + k * 0.015), WEB, bevel=0.003, rot=(-0.12, 0, 0)))
    parts.append(bent([(x - 0.24, DECK + 0.76, 0.36), (x, DECK + 0.78, 0.37), (x + 0.24, DECK + 0.76, 0.36)], 0.018, CHROME))
parts.append(tube((-0.12, DECK, -0.5), (-0.12, DECK + 0.52, -0.42), 0.03, DARK))
parts.append(box((0.07, 0.12, 0.06), (-0.12, DECK + 0.58, -0.42), BLACK, bevel=0.02))
parts.append(box((0.16, 0.04, 0.05), (-0.12, DECK + 0.64, -0.42), BLACK, bevel=0.015))
console_m = Matrix.Translation(g(0, DECK + 0.38, -0.82)) @ Matrix.Rotation(0.4, 4, "X")
con = box((0.6, 0.3, 0.12), (0, 0, 0), DARK, bevel=0.02)
con.data.transform(console_m)
parts.append(con)
for x in (-0.15, 0, 0.15):
    d = cylinder(0.035, 0.02, (x, 0.02, -0.065), DIAL, axis="Z", verts=14)
    d.data.transform(console_m)
    parts.append(d)
for side in (-1, 1):
    parts.append(tube((side * 0.25, DECK, -0.75), (side * 0.25, DECK + 0.28, -0.85), 0.015, CHROME))

# Lights on the nose bar and the tail.
for side in (-1, 1):
    parts.append(cylinder(0.075, 0.08, (side * 0.45, DECK, -1.79), DARK, axis="Z", verts=16))
    parts.append(cylinder(0.06, 0.02, (side * 0.45, DECK, -1.83), HEAD, axis="Z", verts=16))
    parts.append(box((0.14, 0.05, 0.03), (side * 0.55, DECK - 0.02, 1.8), TAIL, bevel=0.01))
parts = [p for p in parts if p is not None]


# --- the wheel: a woven wire tyre with titanium chevrons round it, on a hub dished in ---
def wheel(name):
    radius, width = TYRE["radius"], TYRE["width"]
    half = width / 2
    inner = radius * 0.55
    out = [lathe([(inner, -half * 0.9), (radius * 0.9, -half), (radius * 0.99, -half * 0.75), (radius, 0), (radius * 0.99, half * 0.75), (radius * 0.9, half), (inner, half * 0.9)], MESH, 40, name + "_tyre")]
    # The weave, as fine rings round the tyre.
    for k in range(-3, 4):
        t = k / 3.5
        r = radius * (1 - 0.06 * t * t) + 0.003
        out.append(lathe([(r, t * half * 0.8 - 0.004), (r, t * half * 0.8 + 0.004)], DARK, 40))
    # Chevrons: thin strips in a V across the tread.
    for i in range(20):
        a = i / 20 * math.pi * 2
        for row in (-1, 1):
            s = box((half * 0.95, 0.012, 0.035), (0, 0, 0), TITAN)
            s.data.transform(Matrix.Rotation(a, 4, "X") @ Matrix.Translation(g(row * half * 0.45, radius + 0.004, 0)) @ Matrix.Rotation(row * 0.55, 4, "Z"))
            out.append(s)
    # The hub: a dished disc with holes, a cone and a cap.
    face = half * 0.6
    out.append(lathe([(inner, -half * 0.6), (inner * 1.02, face), (inner * 0.9, face + 0.01), (inner * 0.55, face - 0.03), (inner * 0.3, face - 0.02)], RIM, 32))
    for i in range(8):
        a = i / 8 * math.pi * 2
        out.append(cylinder(0.03, 0.01, (face - 0.012, math.cos(a) * inner * 0.72, math.sin(a) * inner * 0.72), DARK, verts=12))
    out.append(lathe([(0.0, face + 0.06), (0.05, face + 0.05), (0.07, face + 0.01), (inner * 0.3, face - 0.02)], DARK, 20))
    return node(name, out, angle=50)


def fender():
    """Over a wheel: a curved guard, its edges rolled, at the wheel's middle."""
    w = TYRE["width"] + 0.08
    r = TYRE["radius"] + 0.08
    pts = [(0, r * math.sin(a), r * math.cos(a)) for a in (math.radians(55 + 70 * i / 10) for i in range(11))]
    from lib import _curve_object, to_mesh
    o = _curve_object("fender", [[g(*p) for p in pts]], PAINT, bevel=0, extrude=0, kind="POLY")
    o = to_mesh(o)
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.extrude_region_move(TRANSFORM_OT_translate={"value": (w, 0, 0)})
    bpy.ops.object.mode_set(mode="OBJECT")
    o.data.transform(Matrix.Translation((-w / 2, 0, 0)))
    s = o.modifiers.new("solid", "SOLIDIFY")
    s.thickness = 0.02
    b = o.modifiers.new("bevel", "BEVEL")
    b.width = 0.008
    b.segments = 2
    apply_mods(o)
    if not o.data.materials:
        o.data.materials.append(PAINT)
    return node("fender", [o], angle=60)


def strut():
    """From a right-hand wheel's middle up and in to the frame."""
    return node("strut", [tube((0, 0, 0), (-0.3, DECK - TYRE["radius"] - 0.02, 0), 0.035, CHROME),
                          cylinder(0.06, 0.08, (0.02, 0, 0), DARK, verts=16)], angle=50)


def mast():
    return node("mast", [tube((0, -0.75, 0), (0, 0, 0), 0.025, CHROME), cylinder(0.05, 0.08, (0, -0.73, 0), DARK, axis="Y", verts=12),
                         box((0.16, 0.05, 0.06), (0, -0.02, 0), DARK, bevel=0.015)], angle=50)


def dish():
    """A shallow dish, open side forward, its feed on three legs at the focus, at the yoke."""
    prof = [(0.42 * i / 12, (0.42 * i / 12) ** 2 * 0.9) for i in range(13)]
    prof += [(0.43, 0.42 ** 2 * 0.9 + 0.005)] + [(0.42 * i / 12, (0.42 * i / 12) ** 2 * 0.9 - 0.018) for i in range(12, -1, -1)]
    d = lathe(prof, DISHM, 36)
    d.data.transform(Matrix.Rotation(math.pi / 2, 4, "Z"))  # its axis along -z: open toward the front
    out = [d]
    for i in range(6):
        a = i / 6 * math.pi * 2
        out.append(tube((0, 0, 0.05), (math.cos(a) * 0.4, math.sin(a) * 0.4, -0.4 ** 2 * 0.9 + 0.02), 0.006, SILVER))
    out.append(cylinder(0.03, 0.08, (0, 0, -0.3), DARK, axis="Z", verts=12))
    out.append(cylinder(0.04, 0.02, (0, 0, -0.34), SILVER, axis="Z", verts=12))
    for i in range(3):
        a = i / 3 * math.pi * 2
        out.append(tube((math.cos(a) * 0.36, math.sin(a) * 0.36, -0.36 ** 2 * 0.9), (0, 0, -0.28), 0.006, CHROME))
    out.append(box((0.04, 0.12, 0.06), (0, 0, 0.06), DARK, bevel=0.01))
    return node("dish", out, angle=50)


def camera():
    return node("camera", [tube((0, -0.85, 0), (0, 0, 0), 0.022, CHROME), box((0.26, 0.14, 0.18), (0, 0.06, 0), PAINT, bevel=0.025, segs=3),
                           box((0.3, 0.02, 0.22), (0, 0.14, -0.01), DARK, bevel=0.006)]
                + [cylinder(0.035, 0.06, (x, 0.06, -0.11), LENS, axis="Z", verts=16) for x in (-0.07, 0.07)]
                + [cylinder(0.045, 0.04, (x, 0.06, -0.1), DARK, axis="Z", verts=16, cap=False) for x in (-0.07, 0.07)], angle=50)


nodes = [node("body", parts, angle=35), wheel("wheel_front"), fender(), strut(), mast(), dish(), camera()]
bake_ao(nodes[:1] + nodes[1:], ground=False)
export(os.path.join(OUT, "lunar-rover.glb"), nodes)

# Previews: everything in place.
body, wh, fe, st, ma, di, ca = nodes
for z in AXLES:
    for side in (-1, 1):
        at = g(side * TYRE["x"], TYRE["radius"], z)
        for o in (wh, fe, st):
            c = o.copy()
            c.data = o.data
            bpy.context.scene.collection.objects.link(c)
            c.location = at
            c.scale = (side, 1, 1)
for o in (wh, fe, st):
    o.hide_render = True
ma.location = di.location = g(*DISH_AT)
di.rotation_euler = (0.5, 0, -0.6)
ma.rotation_euler = (0, 0, -0.6)
ca.location = g(*CAMERA_AT)
cam = studio()
shoot(cam, os.path.join(OUT, "rover-q.png"), (-4.2, 2.8, -4.6), (0, 0.8, 0), 45)
shoot(cam, os.path.join(OUT, "rover-side.png"), (7.5, 1.4, 0), (0, 0.9, 0), 40)
shoot(cam, os.path.join(OUT, "rover-rear.png"), (3.6, 3.0, 4.6), (0, 0.8, 0), 45)

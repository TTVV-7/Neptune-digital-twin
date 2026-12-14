"""World Drive's flying saucer (src/drive-app/rides/saucer.js), modelled in Blender: the same disc to
the same sizes (4.6 m across, its bottom at the float's y = 0, facing -z). The disc turned in one
smooth profile with panel lines round and across it, blisters on its top, a chrome collar for the
dome, a glowing vent ring and a lens under it, three tucked-up landing pods, and a cockpit with a
seat, a console and the yoke. Its rim ring is a grooved band with a socket for each light.

    python scripts/blender/flying-saucer.py OUT_DIR
    node scripts/pack-ride-art.mjs OUT_DIR/flying-saucer.glb

Nodes: body (all that's fixed: the Garage repaints its "paint") and ring (the rim's band, at its
middle, turning about y; in the rims' colour). The dome, the ring's lights, the glow and beam and
the pilot are the game's own.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import _curve_object, apply_mods, bake_ao, bent, box, cylinder, export, g, lathe, mat, node, reset, shoot, sphere, studio, to_mesh
import bpy
from mathutils import Matrix, Vector

OUT = sys.argv[-1]
reset()

RADIUS = 2.3
HOVER = 0.5
RING_Y = 0.3
LIGHTS = 16

PAINT = mat("paint", 0xb7c2cc, 0.25, 0.65)
UNDER = mat("under", 0x3a4048, 0.4, 0.7)
GROOVE = mat("groove", 0x50575f, 0.5, 0.5)
DARK = mat("dark", 0x26292e, 0.6, 0.3)
FLOOR = mat("floor", 0x1d2128, 0.7)
CHROME = mat("chrome", 0x9aa1a8, 0.22, 0.9)
RIM = mat("rim", 0xd5dbe1, 0.25, 0.75)
VENT = mat("vent", 0x7fe8ff, 0.3, emit=0x5fd8ff, strength=1.2)
BUTTON = mat("button", 0x7fe8c4, 0.4, emit=0x3fd8a0, strength=0.9)
RED = mat("redlamp", 0xff5c5c, 0.4, emit=0xff3030, strength=0.9)


def top_y(r):
    """The top of the disc at radius r: from its edge up to the dome's collar."""
    t = min(1, max(0, (RADIUS - r) / (RADIUS - 0.95)))
    return 0.3 + math.sin(t * math.pi / 2) * 0.25


def under_y(r):
    return 0.28 * (r / (RADIUS + 0.02)) ** 1.6


parts = []
# The disc: top and underside in one profile, a rounded lip at the edge.
rs = [RADIUS - (RADIUS - 0.95) * i / 24 for i in range(1, 25)]
prof = [(0.0, 0.0)] + [(r, under_y(r)) for r in (0.45 * i for i in range(1, 6))] + [(RADIUS, 0.255), (RADIUS + 0.03, 0.28), (RADIUS + 0.01, 0.305)] + [(r, top_y(r)) for r in rs]
disc = lathe(prof, PAINT, 72, "disc", axis="Y")
# The underside in its darker metal: faces below the lip.
for f in disc.data.polygons:
    if f.center.z < 0.25:
        f.material_index = 1
disc.data.materials.append(UNDER)
parts.append(disc)

# Panel lines: rings round the top, and lines across it between them.
for r in (1.3, 1.75, 2.1):
    pts = [g(r * math.sin(a), top_y(r) + 0.004, r * math.cos(a)) for a in (i / 72 * math.pi * 2 for i in range(72))]
    parts.append(to_mesh(_curve_object("groove", [pts], GROOVE, bevel=0.01, resolution=1, cyclic=True)))
for k in range(12):
    a = (k + 0.5) / 12 * math.pi * 2
    pts = [(r * math.sin(a), top_y(r) + 0.004, r * math.cos(a)) for r in (1.0 + 1.2 * i / 8 for i in range(9))]
    parts.append(bent(pts, 0.008, GROOVE, smooth=False))
# Blisters on top between the lines, each with a lamp.
for k in range(6):
    a = k / 6 * math.pi * 2
    r = 1.52
    x, z = r * math.sin(a), r * math.cos(a)
    parts.append(sphere(0.16, (x, top_y(r) - 0.02, z), CHROME, scale=(1, 0.45, 1.4), segs=16, rings=8))
    parts.append(sphere(0.04, (x * 1.06, top_y(r * 1.06) + 0.04, z * 1.06), RED, segs=8, rings=6))
# The dome's collar, and a step of it inward.
parts.append(lathe([(0.9, 0.54), (1.0, 0.55), (1.02, 0.6), (0.98, 0.63), (0.92, 0.6)], CHROME, 48, axis="Y"))

# Underneath: a ring of vents glowing, between two dark rings, and the lens in the middle.
parts.append(lathe([(1.15, under_y(1.15) - 0.002), (1.35, under_y(1.35) - 0.002)], VENT, 64, axis="Y"))
for r in (1.12, 1.38):
    pts = [g(r * math.sin(a), under_y(r) - 0.004, r * math.cos(a)) for a in (i / 64 * math.pi * 2 for i in range(64))]
    parts.append(to_mesh(_curve_object("ventring", [pts], DARK, bevel=0.02, resolution=1, cyclic=True)))
for k in range(24):
    a = k / 24 * math.pi * 2
    parts.append(box((0.02, 0.02, 0.22), (1.25 * math.sin(a), under_y(1.25) - 0.012, 1.25 * math.cos(a)), DARK, rot=(0, a, 0)))
parts.append(lathe([(0.0, -0.005), (0.3, 0.0), (0.42, 0.03), (0.45, 0.05)], CHROME, 40, axis="Y"))

# Three landing pods, tucked up: a housing, a short leg and a foot.
for i in range(3):
    a = i / 3 * math.pi * 2 + math.pi / 3
    x, z = math.sin(a) * 1.45, math.cos(a) * 1.45
    parts.append(sphere(0.2, (x, under_y(1.45) + 0.02, z), UNDER, scale=(1, 0.5, 1), segs=16, rings=8))
    parts.append(cylinder(0.045, 0.18, (x, 0.04, z), CHROME, axis="Y", verts=12))
    parts.append(lathe([(0.0, -0.04), (0.13, -0.03), (0.14, -0.01), (0.08, 0.02), (0.05, 0.03)], DARK, 20, axis="Y"))
    parts[-1].data.transform(Matrix.Translation(g(x, 0, z)))

# The cockpit: its floor, the pilot's seat, a console in an arc ahead with its lit buttons, and the
# yoke on its column.
parts.append(lathe([(0.0, 0.556), (0.92, 0.556)], FLOOR, 40, axis="Y"))
parts.append(box((0.5, 0.12, 0.5), (0, 0.62, 0.15), FLOOR, bevel=0.05, segs=3))
parts.append(box((0.5, 0.55, 0.1), (0, 0.9, 0.42), FLOOR, bevel=0.05, segs=3, rot=(-0.15, 0, 0)))
for k in range(-3, 4):
    a = math.pi + k * 0.2
    x, z = 0.78 * math.sin(a), 0.78 * math.cos(a)
    parts.append(box((0.17, 0.22, 0.12), (x, 0.66, z), DARK, bevel=0.02, rot=(0, a, 0)))
    parts.append(box((0.1, 0.02, 0.05), (x * 0.94, 0.775, z * 0.94), BUTTON if k % 2 else RED, rot=(0, a, 0)))
parts.append(cylinder(0.03, 0.3, (0, 0.7, -0.35), DARK, axis="Y", verts=10))
parts.append(bent([(-0.25, 0.9, -0.32), (-0.22, 0.86, -0.32), (0.22, 0.86, -0.32), (0.25, 0.9, -0.32)], 0.022, DARK))


# --- the rim ring: a band with grooves round it, a socket for each light ---
def ring():
    out = [lathe([(RADIUS - 0.05 + 0.09 * math.cos(a), 0.09 * math.sin(a)) for a in (i / 12 * math.pi * 2 for i in range(13))], RIM, 96, axis="Y")]
    # Two fine grooves round the band, above and below its lights.
    for y in (-0.055, 0.055):
        r = RADIUS - 0.05 + math.sqrt(0.09 ** 2 - y * y) + 0.002
        out.append(lathe([(r, y - 0.006), (r, y + 0.006)], DARK, 96, axis="Y"))
    for i in range(LIGHTS):
        a = i / LIGHTS * math.pi * 2
        out.append(cylinder(0.065, 0.05, (0, 0, 0), CHROME, axis="X", verts=12, cap=False))
        out[-1].data.transform(Matrix.Rotation(a, 4, "Z") @ Matrix.Translation(g(0, 0, RADIUS + 0.03)) @ Matrix.Rotation(math.pi / 2, 4, "Z"))
    for o in out:
        o.data.transform(Matrix.Translation(g(0, RING_Y, 0)))
    return node("ring", out, pivot=(0, RING_Y, 0), angle=50)


ring_node = ring()
body_node = node("body", parts, angle=35)
nodes = [body_node, ring_node]
bake_ao(nodes, ground=False)
export(os.path.join(OUT, "flying-saucer.glb"), nodes)

for o in nodes:
    o.location.z += HOVER
dome = sphere(0.95, (0, 0.55 + HOVER, 0), mat("glass", 0x1a2633, 0.08, 0.4, alpha=0.55), scale=(1, 0.85, 1), segs=32, rings=16)
for v in dome.data.vertices:
    if v.co.z < 0.55 + HOVER:
        v.co.z = 0.55 + HOVER
cam = studio()
shoot(cam, os.path.join(OUT, "saucer-q.png"), (-5.5, 3.6, -6.2), (0, 0.7, 0), 45)
shoot(cam, os.path.join(OUT, "saucer-side.png"), (9, 0.9, 0), (0, 0.8, 0), 40)
shoot(cam, os.path.join(OUT, "saucer-under.png"), (4.5, 0.25, 5.5), (0, 0.6, 0), 45)

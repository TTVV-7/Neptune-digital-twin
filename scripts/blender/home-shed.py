"""World Drive's starter garage on the Moon (src/drive-app/home-garage.js's shed), modelled in Blender:
the same 12 x 14 m footprint and 5.5 m walls, its door facing -z and open, so the walls the car
hits and where the pets and the roof's decorations go stay as they were. A prefab lunar garage:
ribbed panel walls on a dark skirt, corner and middle posts, a flat roof with a parapet, roof
vents and a hatch; a lintel over the opening with the rolled-up door's drum and hazard stripes
down the posts and under the lintel, two flood lamps; inside a light strip, a workbench, a tool
wall and a stack of tyres; a round airlock hatch on the side.

    python scripts/blender/home-shed.py OUT_DIR
    node scripts/pack-ride-art.mjs OUT_DIR/home-shed.glb

Node: body. Its "paint" is the walls' (home-garage.js repaints it with the garage's paint), its
"door" the door's drum (gold with the gold door).
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import bake_ao, box, cylinder, export, mat, node, reset, shoot, studio
import bpy

OUT = sys.argv[-1]
reset()

W, D, H, T = 12.0, 14.0, 5.5, 0.5
Z0 = -D / 2  # the front

PAINT = mat("paint", 0xe4e6ea, 0.6, 0.1)
TRIM = mat("trim", 0x30343c, 0.6, 0.3)
FLOOR = mat("floor", 0x5b5e63, 0.95)
DOOR = mat("door", 0x9aa0a8, 0.45, 0.45)
LAMP = mat("lamp", 0xfff4d6, 0.4, emit=0xfff0d0, strength=2.0)
YELLOW = mat("hazard", 0xf2c230, 0.5, 0.1)
BLACK = mat("black", 0x17191d, 0.7, 0.1)
GLASS = mat("glass", 0x1c2a36, 0.1, 0.4)
RUBBER = mat("rubber", 0x1b1c1f, 0.85)
STEEL = mat("steel", 0xb9bec6, 0.4, 0.7)
RED = mat("red", 0xc8283a, 0.5, 0.1)

parts = []
add = parts.append

# Floor slab, a parking line and the sill.
add(box((W, 0.12, D), (0, 0.06, 0), FLOOR, bevel=0.03))
for x in (-2.0, 2.0):
    add(box((0.12, 0.01, D - 3), (x, 0.125, 0.8), YELLOW))
add(box((W, 0.08, 0.5), (0, 0.16, Z0 + 0.25), TRIM, bevel=0.02))

# The walls: a skin inside, ribs outside (a rib every half metre), a dark skirt at their foot.
add(box((W, H, T * 0.6), (0, H / 2, D / 2 - T * 0.3), PAINT, bevel=0.03))  # back
for s in (-1, 1):
    add(box((T * 0.6, H, D), (s * (W / 2 - T * 0.3), H / 2, 0), PAINT, bevel=0.03))
rib = 0.5
n = int(W / rib)
for i in range(1, n):
    x = -W / 2 + i * rib
    add(box((0.18, H - 0.9, 0.12), (x, 0.55 + (H - 0.9) / 2, D / 2 + 0.06), PAINT, bevel=0.03))
n = int(D / rib)
for s in (-1, 1):
    for i in range(1, n):
        z = -D / 2 + i * rib
        if s < 0 and abs(z - 1.5) < 1.4:
            continue  # the airlock's place
        add(box((0.12, H - 0.9, 0.18), (s * (W / 2 + 0.06), 0.55 + (H - 0.9) / 2, z), PAINT, bevel=0.03))
# The skirt, all round but the front.
add(box((W + 0.3, 0.55, 0.3), (0, 0.275, D / 2 + 0.05), TRIM, bevel=0.04))
for s in (-1, 1):
    add(box((0.3, 0.55, D + 0.3), (s * (W / 2 + 0.05), 0.275, 0.05), TRIM, bevel=0.04))
# Corner posts and a post in the middle of each side, a band along the top of the walls.
for x in (-W / 2, W / 2):
    for z in (Z0, D / 2):
        add(box((0.7, H, 0.7), (x, H / 2, z), TRIM, bevel=0.06))
    add(box((0.45, H, 0.45), (x, H / 2, 0.5), TRIM, bevel=0.05))
add(box((W + 0.3, 0.35, 0.3), (0, H - 0.3, D / 2 + 0.05), TRIM, bevel=0.04))
for s in (-1, 1):
    add(box((0.3, 0.35, D + 0.3), (s * (W / 2 + 0.05), H - 0.3, 0.05), TRIM, bevel=0.04))

# The roof: a slab, the parapet round it (its top at H + 0.4, as the code's roof is), vents and a hatch.
add(box((W, 0.2, D), (0, H + 0.05, 0), PAINT, bevel=0.03))
add(box((W + 0.6, 0.4, 0.35), (0, H + 0.2, Z0 - 0.12), TRIM, bevel=0.05))
add(box((W + 0.6, 0.4, 0.35), (0, H + 0.2, D / 2 + 0.12), TRIM, bevel=0.05))
for s in (-1, 1):
    add(box((0.35, 0.4, D + 0.6), (s * (W / 2 + 0.12), H + 0.2, 0), TRIM, bevel=0.05))
for x, z in ((3.2, 3.6), (3.2, 5.0)):
    add(box((1.2, 0.35, 0.9), (x, H + 0.33, z), STEEL, bevel=0.06))
    for k in range(4):
        add(box((1.0, 0.04, 0.06), (x, H + 0.52, z - 0.3 + k * 0.2), TRIM))
add(cylinder(0.55, 0.25, (-3.4, H + 0.28, -1.0), TRIM, axis="Y", verts=24))
add(cylinder(0.45, 0.08, (-3.4, H + 0.44, -1.0), STEEL, axis="Y", verts=24))

# The front: a lintel over the opening (its bottom at H - 1.1), the door's drum under it, posts
# either side, hazard stripes down the posts and along the lintel's foot.
add(box((W, 1.1, T), (0, H - 0.55, Z0 + T / 2), PAINT, bevel=0.04))
add(box((W - 2 * T, 0.5, 0.35), (0, H - 1.35, Z0 + T + 0.2), DOOR, bevel=0.08))
add(cylinder(0.27, W - 2 * T - 0.1, (0, H - 1.35, Z0 + T + 0.38), DOOR, axis="X", verts=20))
for s in (-1, 1):
    add(box((0.5, H - 1.1, 0.5), (s * (W / 2 - 0.25), (H - 1.1) / 2, Z0 + 0.25), TRIM, bevel=0.04))
    # Stripes: alternate yellow and black bands on the post's front face, slanted.
    for k in range(14):
        y = 0.15 + k * 0.3 + 0.15
        add(box((0.4, 0.3, 0.04), (s * (W / 2 - 0.25), y, Z0 - 0.01), YELLOW if k % 2 == 0 else BLACK))
for k in range(int((W - 1.0) / 0.35)):
    x = -W / 2 + 0.5 + 0.175 + k * 0.35
    add(box((0.35, 0.2, 0.04), (x, H - 1.0, Z0 - 0.01), YELLOW if k % 2 == 0 else BLACK))
# Flood lamps over the door, and a little sign plate in the middle of the lintel.
for x in (-3.5, 3.5):
    add(box((0.9, 0.25, 0.45), (x, H - 0.15, Z0 - 0.25), TRIM, bevel=0.05))
    add(box((0.75, 0.05, 0.35), (x, H - 0.29, Z0 - 0.27), LAMP))
add(box((1.6, 0.45, 0.06), (0, H - 0.55, Z0 - 0.03), STEEL, bevel=0.03))
add(box((1.2, 0.08, 0.02), (0, H - 0.47, Z0 - 0.07), RED))
add(box((1.2, 0.08, 0.02), (0, H - 0.63, Z0 - 0.07), TRIM))

# Inside: the light strip, a workbench and a tool wall at the back, a stack of tyres, a fuel cell.
add(box((W * 0.6, 0.1, 0.6), (0, H - 0.08, 0), LAMP))
add(box((W * 0.6 + 0.2, 0.08, 0.8), (0, H - 0.02, 0), TRIM))
bz = D / 2 - T * 0.6 - 0.45
add(box((3.6, 0.1, 0.8), (-2.5, 0.95, bz), STEEL, bevel=0.02))
for x in (-4.1, -0.9):
    add(box((0.1, 0.9, 0.7), (x, 0.47, bz), TRIM))
add(box((3.0, 0.5, 0.6), (-2.5, 0.35, bz), TRIM, bevel=0.03))
add(box((3.6, 1.5, 0.05), (-2.5, 2.1, D / 2 - T * 0.6 - 0.03), mat("pegboard", 0x6a5e4a, 0.9)))
for k, (x, y) in enumerate(((-3.8, 2.3), (-3.3, 2.5), (-2.7, 2.2), (-2.1, 2.6), (-1.5, 2.3), (-1.1, 1.8))):
    add(box((0.08, 0.45 + 0.1 * (k % 3), 0.05), (x, y, D / 2 - T * 0.6 - 0.08), [RED, STEEL, YELLOW][k % 3]))
for k in range(4):
    add(cylinder(0.36, 0.26, (3.8, 0.25 + k * 0.27, bz - 0.2), RUBBER, axis="Y", verts=24))
    add(cylinder(0.2, 0.27, (3.8, 0.25 + k * 0.27, bz - 0.2), STEEL, axis="Y", verts=16))
add(cylinder(0.35, 1.3, (2.4, 0.78, bz), RED, axis="Y", verts=20))
add(cylinder(0.12, 0.2, (2.4, 1.52, bz), STEEL, axis="Y", verts=12))

# The airlock on the left side: a round hatch in a square frame, a porthole in it, a step under it.
ax, az = -W / 2 - 0.12, 1.5
add(box((0.2, 2.6, 2.2), (ax, 1.6, az), TRIM, bevel=0.06))
add(cylinder(0.95, 0.12, (ax - 0.12, 1.55, az), STEEL, axis="X", verts=32))
add(cylinder(0.3, 0.06, (ax - 0.2, 1.9, az), GLASS, axis="X", verts=20))
add(box((0.05, 0.12, 0.8), (ax - 0.22, 1.3, az), TRIM))
add(box((0.7, 0.16, 1.4), (ax - 0.45, 0.08, az), STEEL, bevel=0.03))

body = node("body", parts)
nodes = [body]
bake_ao(nodes, samples=64, floor=0.55, distance=1.2, ground_size=80)
export(os.path.join(OUT, "home-shed.glb"), nodes)

if os.environ.get("PREVIEW"):
    cam = studio()
    shoot(cam, os.path.join(OUT, "home-shed.png"), (14, 9, -22), (0, 2.5, 0), lens=35)

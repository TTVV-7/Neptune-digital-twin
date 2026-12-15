"""World Drive's rocket (src/drive-app/rocket.js's makeRocket, flown in rocket mode between worlds),
modelled in Blender: a retro rocket the same size as the code's (0.72 m round, its body from
y = -1.6 to 1.6 and its nose to 3.1, three fins round its foot), standing up +y, its portholes
toward +z. A body turned in one smooth profile with an ogive nose, a red band and chrome rings,
panel seams, two portholes in chrome rims, a hatch, three swept fins with rounded edges and pods
on their tips, and the engine's bell under it.

    python scripts/blender/rocket.py OUT_DIR
    node scripts/pack-ride-art.mjs OUT_DIR/rocket.glb

Node: body. The flame stays the game's own.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import bake_ao, box, cylinder, export, g, lathe, mat, node, panel, reset, shoot, sphere, studio, subsurf
import bpy

OUT = sys.argv[-1]
reset()

WHITE = mat("white", 0xf2f2f0, 0.35, 0.15)
RED = mat("red", 0xe0342b, 0.4, 0.1)
CHROME = mat("chrome", 0xc9ced4, 0.18, 0.95)
DARK = mat("dark", 0x2a2d33, 0.5, 0.6)
SEAM = mat("seam", 0x9da3aa, 0.5, 0.3)
GLASS = mat("glass", 0x6fc3ff, 0.08, 0.4, emit=0x15405e, strength=1.0)


def radius_at(y):
    """The body's radius at height y: a gentle bulge, narrowing to its foot; the ogive nose above."""
    if y <= 1.6:
        t = (y + 1.7) / 3.3
        return 0.66 + 0.07 * math.sin(math.pi * min(1, t * 1.15)) - 0.06 * max(0, 0.15 - t) / 0.15
    u = (y - 1.6) / 1.55
    return max(0.0, 0.69 * math.sqrt(max(0, 1 - u ** 1.7)))


parts = []
# The body: white up to the band, red over the nose.
ys = [-1.7 + i * 0.05 for i in range(67)]
body = lathe([(radius_at(y) - 0.002, y) for y in ys] + [(0.0, 1.6)], WHITE, 48, "hull", axis="Y")
parts.append(body)
nose = lathe([(radius_at(1.6 + i * 0.05), 1.6 + i * 0.05) for i in range(32)] + [(0.0, 3.15)], RED, 48, "nose", axis="Y")
parts.append(nose)
# A tip, a red band low on the body, chrome rings at the joins, the seams between panels.
parts.append(sphere(0.06, (0, 3.12, 0), CHROME, segs=16, rings=8))
parts.append(lathe([(radius_at(y) + 0.006, y) for y in (-0.55, -0.5, -0.3, -0.1, 0.0)], RED, 48, "band", axis="Y"))
for y in (1.6, -1.55):
    parts.append(lathe([(radius_at(y) + 0.004, y - 0.05), (radius_at(y) + 0.03, y - 0.03), (radius_at(y) + 0.03, y + 0.03), (radius_at(y) + 0.004, y + 0.05)], CHROME, 48, "ring", axis="Y"))
for y in (0.6, -1.0):
    parts.append(lathe([(radius_at(y) + 0.003, y - 0.012), (radius_at(y) + 0.003, y + 0.012)], SEAM, 48, "seam", axis="Y"))

# Two portholes toward +z: a chrome rim and the glass, and a hatch below them with its handle.
for y, rr in ((1.05, 0.22), (0.35, 0.16)):
    r = radius_at(y)
    rim = cylinder(rr + 0.05, 0.08, (0, y, r - 0.01), CHROME, axis="Z", verts=32)
    parts.append(rim)
    parts.append(sphere(rr, (0, y, r + 0.0), GLASS, scale=(1, 1, 0.35), segs=24, rings=12))
r = radius_at(-0.5)
for dy in (-0.42, 0.42):
    parts.append(box((0.62, 0.025, 0.03), (0, -0.5 + dy, r + 0.01), SEAM))
for s in (-1, 1):
    parts.append(box((0.025, 0.84, 0.03), (s * 0.3, -0.5, r - 0.0), SEAM))
parts.append(box((0.22, 0.05, 0.06), (0.12, -0.5, r + 0.04), CHROME, bevel=0.015))

# Three fins: swept, rounded, each with a pod on its tip.
for i in range(3):
    turn = i / 3 * math.pi * 2 + math.pi / 3  # (none in front of the portholes)
    # A side profile ( out, up ) of the fin, made solid 0.09 thick, in its own plane, then turned.
    prof = [(0.0, -0.2), (0.5, -1.25), (0.62, -1.95), (0.52, -2.15), (0.0, -1.55)]
    fin = panel([(-o, y) for o, y in prof], -0.045, 0.045, RED, bevel=0.03, name="fin")
    # panel() lays ( z, y ) out along -z: the fin's "out" is along -z; turn it out along its angle.
    fin.location = g(0, 0, 0)
    import mathutils
    m = mathutils.Matrix.Translation(g(0, 0, 0))
    for v in fin.data.vertices:
        x, gz, y = v.co.x, -v.co.y, v.co.z
        out = -gz + radius_at(y) - 0.04
        nx, nz = math.sin(turn) * out + math.cos(turn) * x, math.cos(turn) * out - math.sin(turn) * x
        v.co = g(nx, y, nz)
    fin.data.update()
    parts.append(fin)
    tip = radius_at(-1.6) + 0.58
    pod = lathe([(0.0, -2.35), (0.06, -2.28), (0.085, -2.1), (0.085, -1.55), (0.05, -1.35), (0.0, -1.25)], CHROME, 20, "pod", axis="Y")
    for v in pod.data.vertices:
        x, gz, y = v.co.x, -v.co.y, v.co.z
        v.co = g(x + math.sin(turn) * tip, y, gz + math.cos(turn) * tip)
    pod.data.update()
    parts.append(pod)

# The engine: a skirt under the body and the bell.
parts.append(lathe([(0.6, -1.68), (0.5, -1.82), (0.36, -1.9)], DARK, 40, "skirt", axis="Y"))
parts.append(lathe([(0.2, -1.85), (0.24, -1.95), (0.34, -2.15), (0.44, -2.38), (0.41, -2.38), (0.31, -2.17), (0.22, -1.98), (0.17, -1.88)], CHROME, 40, "bell", axis="Y"))

nodes = [node("body", parts, angle=45)]
bake_ao(nodes, samples=64, floor=0.55, distance=0.4, ground=False)
export(os.path.join(OUT, "rocket.glb"), nodes)

if os.environ.get("PREVIEW"):
    cam = studio()
    nodes[0].location = (0, 0, 2.5)
    shoot(cam, os.path.join(OUT, "rocket.png"), (4.5, 3.0, 7.5), (0, 2.6, 0), lens=40)

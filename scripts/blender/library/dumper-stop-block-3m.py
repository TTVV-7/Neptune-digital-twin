"""Steel dumper stop block for a tipping edge, modelled in Blender for the library (npm run
blender-model -- dumper-stop-block-3m).

A 3 m welded steel stop: a sloped face toward the dumper (front, -z) and a steeper back, closed
by end plates, painted yellow with black diagonal hazard stripes on the face; two lifting eyes on
top, three anchor feet at the back with ground pins through them, and a marker post with its
reflector at each end so it is seen when reversing.

    ~/.venvs/bpy/bin/python scripts/blender/library/dumper-stop-block-3m.py OUT_DIR
"""
import math
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import bpy  # noqa: E402  (first: bmesh comes with it)
import bmesh  # noqa: E402
from lib import apply_mods, bar, cylinder, g, hard, library_item, link, mat, node, panel, rbox, reset  # noqa: E402

ITEM = dict(
    id="dumper-stop-block-3m",
    name="Dumper stop block, steel (3 m, tipping edge stop with hazard stripes)",
    category="Barriers & fencing",
    keywords="stop block stop log dumper stop tipping edge stop wheel stop excavation edge protection tip edge "
    "dump truck stop berm edge barrier reversing stop spoil tip haul road edge",
    size=(3.024, 1.0, 0.84),
)

reset()

YELLOW = mat("paint", 0xf0b51b, 0.5, 0.15)
BLACK = mat("stripe", 0x1a1b1d, 0.55, 0.1)
STEEL = mat("steel", 0x6c7177, 0.5, 0.65)
ORANGE = mat("post", 0xe8641b, 0.5)
REFLECT = mat("reflector", 0xf4f4f4, 0.2, 0.6)
RED = mat("reflector-red", 0xc4161c, 0.25, 0.4, emit=0x9a1010, strength=0.2)

parts = []
P = parts.append

L = 3.0
H = 0.45
# Section ( z, y ): a long slope up from the front toe, a short top, a steep back.
FRONT_TOE, FRONT_TOP, BACK_TOP, BACK_TOE = -0.42, -0.06, 0.08, 0.2
P(panel([(FRONT_TOE, 0.0), (BACK_TOE, 0.0), (BACK_TOP, H), (FRONT_TOP, H)], -L / 2, L / 2, YELLOW, bevel=0.012, name="block"))
for s in (-1, 1):
    P(panel([(FRONT_TOE - 0.01, 0.0), (BACK_TOE + 0.01, 0.0), (BACK_TOP + 0.01, H + 0.01), (FRONT_TOP - 0.01, H + 0.01)],
            *sorted((s * L / 2, s * (L / 2 + 0.012))), YELLOW, bevel=0.004, name="endplate"))


def face_quad(corners, material, t=0.004, name="stripe"):
    """A thin plate on a face: its corners (game points, convex, in order), given a thickness out of the face."""
    bm = bmesh.new()
    vs = [bm.verts.new(g(*c)) for c in corners]
    bm.faces.new(vs)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = link(bpy.data.objects.new(name, me))
    me.materials.append(material)
    m = o.modifiers.new("solid", "SOLIDIFY")
    m.thickness = t
    m.offset = 1
    apply_mods(o)
    return hard(o)


# Hazard stripes on the sloped face, leaning at 45 degrees along it; cut at the ends.
dz, dy = FRONT_TOP - FRONT_TOE, H
slant = math.hypot(dz, dy)
nz, ny = -dy / slant, dz / slant  # the face's outward normal (toward the front, up)
off = 0.003
W, PITCH = 0.18, 0.36
x = -L / 2 - slant


def on_face(xx, t):
    """A point on the sloped face: xx across, t up its slope (0 the toe, 1 the top), just proud of it."""
    return (xx, t * dy + ny * off, FRONT_TOE + t * dz + nz * off)


lo, hi = -L / 2 + 0.02, L / 2 - 0.02
while x < L / 2:
    # A stripe leaning along the face: its foot at x, its head 0.9 of the slant over; clipped to the ends.
    quad = [(x, 0.04), (x + W, 0.04), (x + slant * 0.9 + W, 0.96), (x + slant * 0.9, 0.96)]
    clipped = []
    for (xa, ta), (xb, tb) in zip(quad, quad[1:] + quad[:1]):
        ina, inb = lo <= xa <= hi, lo <= xb <= hi
        if ina:
            clipped.append((xa, ta))
        if ina != inb:
            edge = lo if min(xa, xb) < lo else hi
            k = (edge - xa) / (xb - xa)
            clipped.append((edge, ta + (tb - ta) * k))
    if len(clipped) >= 3:
        P(face_quad([on_face(xx, t) for xx, t in clipped], BLACK))
    x += PITCH

# Lifting eyes on top, and the anchor feet with their pins at the back.
for x in (-0.9, 0.9):
    P(panel([(-0.05, H - 0.01), (0.05, H - 0.01), (0.05, H + 0.06), (0.0, H + 0.1), (-0.05, H + 0.06)], x - 0.012, x + 0.012, STEEL, bevel=0.004, name="eye"))
    P(cylinder(0.018, 0.03, (x, H + 0.055, 0.0), STEEL, axis="X", verts=12, name="eye-hole"))
for x in (-1.2, 0.0, 1.2):
    P(rbox((0.2, 0.02, 0.22), (x, 0.0, BACK_TOE + 0.1), STEEL, bevel=0.004, base=True, name="foot"))
    P(panel([(BACK_TOE - 0.03, 0.02), (BACK_TOE + 0.12, 0.02), (BACK_TOE - 0.03, 0.17)], x - 0.008, x + 0.008, STEEL, bevel=0.003, name="foot-gusset"))
    P(cylinder(0.02, 0.12, (x + 0.05, 0.06, BACK_TOE + 0.16), STEEL, axis="Y", verts=10, name="pin"))
    P(cylinder(0.035, 0.015, (x + 0.05, 0.125, BACK_TOE + 0.16), STEEL, axis="Y", verts=12, name="pin-head"))

# Marker posts at the ends: orange posts with white and red reflectors toward the front.
for s in (-1, 1):
    px = s * (L / 2 - 0.12)
    P(rbox((0.08, 0.55, 0.08), (px, H, 0.0), ORANGE, bevel=0.012, base=True, name="marker-post"))
    P(rbox((0.1, 0.02, 0.1), (px, H - 0.01, 0.0), STEEL, bevel=0.004, base=True, name="post-plate"))
    P(rbox((0.06, 0.1, 0.006), (px, H + 0.4, -0.043), REFLECT, bevel=0.002, segs=1, base=True, name="reflector"))
    P(rbox((0.06, 0.08, 0.006), (px, H + 0.27, -0.043), RED, bevel=0.002, segs=1, base=True, name="reflector"))

item = node("stop", parts, angle=40)
library_item(ITEM, [item], ao_floor=0.42, ao_distance=0.3)

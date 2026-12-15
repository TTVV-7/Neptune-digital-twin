"""The garage's pets (src/drive-app/pets.js), modelled in Blender to the code's sizes: the pup, the
tabby cat sitting on the roof and the robo-pup. Each moving part is its own node with its origin
where the code turns it, so pets.js can swing the legs, wag the tail, tilt the head and spin the
robo-pup's wheels as it did its own: the heads' origins are where the code's heads are (what a pet
wears sits on its head as before). They face +z, as the code's do, standing on y 0.

    python scripts/blender/pets.py OUT_DIR
    node scripts/pack-ride-art.mjs OUT_DIR/pets.glb

Nodes: pup-body, pup-head, pup-leg-0..3, pup-tail; cat-body, cat-head, cat-tail; bot-body, bot-head,
bot-eyes, bot-antenna, bot-wheel-0..5.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import apply_mods, bake_ao, bent, blob, box, cylinder, export, g, join, lathe, link, mat, node, recentre, reset, shoot, smooth, sphere, studio, tube
from hw import xf
import bmesh
import bpy

OUT = sys.argv[-1]
reset()

COAT = mat("coat", 0xc8925a, 0.85)
CREAM = mat("cream", 0xf3dcb8, 0.85)
BROWN = mat("brown", 0x5a3a22, 0.85)
NOSE = mat("nose", 0x1d1410, 0.2, 0.05)
TONGUE = mat("tongue", 0xe86a7a, 0.4)
COLLAR = mat("collar", 0xd8312c, 0.5)
GOLD = mat("tag", 0xffc83a, 0.25, 0.9)
EYE = mat("eye", 0x140c06, 0.08, 0.05)
SHINE = mat("shine", 0xffffff, 0.3, 0.0, emit=0xffffff, strength=0.6)
TABBY = mat("tabby", 0x8d8f99, 0.85)
STRIPE = mat("stripe", 0x4b4d57, 0.85)
WHITE = mat("white", 0xeeeef2, 0.85)
PINK = mat("pink", 0xf0a0b0, 0.5)
GREEN = mat("cat-eye", 0x8bd24a, 0.08, 0.05)
SHELL = mat("shell", 0xf2f3f5, 0.25, 0.25)
TRIM = mat("trim", 0xff8a1f, 0.35, 0.3)
DARK = mat("dark", 0x2b2f37, 0.5, 0.4)
SCREEN = mat("screen", 0x0c1118, 0.08, 0.2)
GLOW = mat("glow", 0x3ef0ff, 0.3, 0.0, emit=0x3ef0ff, strength=2.0)
RED = mat("red-light", 0xff3a3a, 0.3, 0.0, emit=0xff3a3a, strength=2.0)


# A metaball's surface is this much of its radius out (at blob()'s threshold): its radii are
# scaled up by it so each part's surface is where the code's sphere of that radius was.
REACH = 0.574


def fur(name, elements, material, resolution=0.01, keep=0.2):
    """A smooth part melted from metaballs (lib.blob's elements, their radii the surface's), thinned
    to `keep` of its faces."""
    scaled = []
    for e in elements:
        if e[0] == "capsule":
            scaled.append((e[0], e[1], e[2], e[3] / REACH))
        else:
            scaled.append((e[0], e[1], e[2] / REACH, *e[3:]))
    o = blob(name, scaled, material, resolution=resolution, threshold=0.6)
    if keep < 1:
        from lib import decimate
        decimate(o, keep)
    return soft(o)


def paint(o, materials, pick):
    """Give each face of o a material from `materials` by pick( x, y, z ) of its middle (game frame),
    an index into them."""
    me = o.data
    me.materials.clear()
    for m in materials:
        me.materials.append(m)
    for f in me.polygons:
        c = o.matrix_world @ f.center
        f.material_index = pick(c.x, c.z, -c.y)
    return o


def soft(o):
    o["soft"] = True
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.shade_smooth()
    return o


def eye(at, r, iris, slit=False, turn=0.0):
    """A glossy eye, a little flat, with a highlight (and a slit for a cat)."""
    x, y, z = at
    out = [soft(sphere(r, at, iris, scale=(1, 1.1, 0.7), segs=20, rings=12))]
    if slit:
        out.append(soft(sphere(r * 0.35, (x, y, z + r * 0.55), EYE, scale=(0.6, 2.4, 0.5), segs=12, rings=8)))
    out.append(soft(sphere(r * 0.28, (x + r * 0.3, y + r * 0.35, z + r * 0.6), SHINE, segs=10, rings=6)))
    return out


def ellipsoid_mesh(at, r, scale, material, segs=20, rings=12):
    return soft(sphere(r, at, material, scale=scale, segs=segs, rings=rings))


# --- the pup ---------------------------------------------------------------------------------------

def pup():
    nodes = []
    body = fur("pup-body", [
        ("capsule", (0, 0.5, -0.24), (0, 0.5, 0.16), 0.23),
        ("ball", (0, 0.47, 0.22), 0.2),
        ("capsule", (0, 0.56, 0.26), (0, 0.72, 0.38), 0.14),
        ("ball", (0, 0.58, -0.36), 0.12),
    ], COAT, resolution=0.012)
    soft(body)
    # Cream underneath and down its chest.
    paint(body, [COAT, CREAM], lambda x, y, z: 1 if (y < 0.4 and abs(x) < 0.15) or (z > 0.22 and y < 0.62 and abs(x) < 0.13) else 0)
    collar = lathe([(0.17, -0.032), (0.195, -0.024), (0.202, 0.0), (0.195, 0.024), (0.17, 0.032)], COLLAR, 28, "collar", axis="Y")
    xf(collar, (0, 0.66, 0.33), (math.pi / 2 - 0.5 - math.pi / 2, 0, 0))
    soft(collar)
    tag = ellipsoid_mesh((0, 0.555, 0.5), 0.035, (1, 1, 0.4), GOLD)
    nodes.append(node("pup-body", [body, collar, tag]))

    head_at = (0, 0.84, 0.42)
    hx, hy, hz = head_at
    H = lambda x, y, z: (hx + x, hy + y, hz + z)
    skull = fur("pup-head", [
        ("ellipsoid", H(0, 0, 0), 0.2, (1, 0.95, 1)),
        ("ellipsoid", H(0, -0.05, 0.15), 0.12, (0.95, 0.75, 1.1)),
        ("ball", H(-0.06, -0.08, 0.12), 0.09),
        ("ball", H(0.06, -0.08, 0.12), 0.09),
    ], COAT, resolution=0.008)
    soft(skull)
    # The muzzle and cheeks cream, a dark patch round one eye, a tan dot over each eye.
    def head_paint(x, y, z):
        lx, ly, lz = x - hx, y - hy, z - hz
        if math.dist((lx, ly, lz), (0.085, 0.05, 0.13)) < 0.075:
            return 2
        if lz > 0.09 and ly < -0.01:
            return 1
        if any(math.dist((lx, ly, lz), (s * 0.085, 0.11, 0.16)) < 0.025 for s in (-1, 1)):
            return 1
        return 0
    paint(skull, [COAT, CREAM, BROWN], head_paint)
    parts = [skull]
    parts.append(ellipsoid_mesh(H(0, 0.0, 0.28), 0.042, (1.35, 0.95, 0.9), NOSE))
    parts.append(ellipsoid_mesh(H(0, -0.135, 0.22), 0.045, (0.75, 0.3, 1.0), TONGUE))
    for s in (-1, 1):
        parts += eye(H(s * 0.085, 0.05, 0.165), 0.035, EYE)
        # Floppy ears, from the top of the head down its sides.
        ear = fur("ear", [("capsule", H(s * 0.15, 0.1, -0.02), H(s * 0.2, -0.08, -0.0), 0.06), ("ellipsoid", H(s * 0.2, -0.07, 0.0), 0.07, (0.5, 1.0, 1.0))], BROWN, resolution=0.008)
        soft(ear)
        parts.append(ear)
    nodes.append(node("pup-head", parts, pivot=head_at))

    for i, (x, z) in enumerate([(-0.13, 0.2), (0.13, 0.2), (0.13, -0.24), (-0.13, -0.24)]):
        leg = fur("leg", [("capsule", (x, 0.44, z), (x, 0.1, z + 0.01), 0.065), ("ellipsoid", (x, 0.045, z + 0.035), 0.065, (1.0, 0.6, 1.35))], COAT, resolution=0.008)
        soft(leg)
        paint(leg, [COAT, CREAM], lambda px, py, pz: 1 if py < 0.1 else 0)
        nodes.append(node(f"pup-leg-{i}", [leg], pivot=(x, 0.42, z)))

    tail = bent([(0, 0.6, -0.42), (0, 0.7, -0.5), (0, 0.84, -0.52), (0, 0.93, -0.46)], 0.04, COAT, smooth=True, resolution=3)
    tip = ellipsoid_mesh((0, 0.93, -0.46), 0.036, (1, 1, 1), CREAM)
    soft(tail)
    nodes.append(node("pup-tail", [tail, tip], pivot=(0, 0.6, -0.42)))
    return nodes


# --- the cat ---------------------------------------------------------------------------------------

def cat():
    nodes = []
    body = fur("cat-body", [
        ("ellipsoid", (0, 0.2, -0.04), 0.26, (1.0, 0.85, 1.05)),
        ("ellipsoid", (0, 0.42, 0.04), 0.17, (1.0, 1.25, 0.95)),
        ("ellipsoid", (0.17, 0.13, -0.06), 0.14, (0.75, 0.95, 1.25)),
        ("ellipsoid", (-0.17, 0.13, -0.06), 0.14, (0.75, 0.95, 1.25)),
        ("capsule", (0.075, 0.3, 0.22), (0.075, 0.05, 0.26), 0.05),
        ("capsule", (-0.075, 0.3, 0.22), (-0.075, 0.05, 0.26), 0.05),
        ("ellipsoid", (0.075, 0.035, 0.28), 0.055, (1.0, 0.6, 1.35)),
        ("ellipsoid", (-0.075, 0.035, 0.28), 0.055, (1.0, 0.6, 1.35)),
        ("ellipsoid", (0.2, 0.03, 0.1), 0.06, (0.9, 0.55, 1.4)),
        ("ellipsoid", (-0.2, 0.03, 0.1), 0.06, (0.9, 0.55, 1.4)),
    ], TABBY, resolution=0.01)
    soft(body)

    def body_paint(x, y, z):
        if y < 0.075:
            return 2
        if z > 0.14 and 0.24 < y < 0.52 and abs(x) < 0.075 + (0.52 - y) * 0.15:
            return 2
        # Tabby stripes ringing it, wavy, but not down its front.
        a = math.atan2(x, -z)
        if z < 0.15 and math.sin(y * 44 + math.sin(a * 3) * 1.2) > 0.45:
            return 1
        return 0
    paint(body, [TABBY, STRIPE, WHITE], body_paint)
    # The tail curls round on the roof (its tip a node of its own, to flick).
    tail = bent([(0, 0.06, -0.24), (0.17, 0.045, -0.26), (0.28, 0.04, -0.06), (0.26, 0.035, 0.12)], 0.045, TABBY, smooth=True, resolution=3)
    soft(tail)
    paint(tail, [TABBY, STRIPE], lambda x, y, z: 1 if math.sin((math.atan2(x - 0.1, z + 0.05)) * 9) > 0.5 else 0)
    nodes.append(node("cat-body", [body, tail]))

    head_at = (0, 0.74, 0.05)
    hx, hy, hz = head_at
    H = lambda x, y, z: (hx + x, hy + y, hz + z)
    skull = fur("cat-head", [
        ("ellipsoid", H(0, 0, 0), 0.17, (1.1, 0.95, 1.0)),
        ("ellipsoid", H(-0.085, -0.06, 0.07), 0.085, (1.1, 0.8, 0.9)),
        ("ellipsoid", H(0.085, -0.06, 0.07), 0.085, (1.1, 0.8, 0.9)),
        ("ellipsoid", H(0, -0.06, 0.12), 0.07, (1.1, 0.75, 0.9)),
    ], TABBY, resolution=0.007)
    soft(skull)

    def head_paint(x, y, z):
        lx, ly, lz = x - hx, y - hy, z - hz
        if lz > 0.1 and ly < -0.035 and abs(lx) < 0.075:
            return 2
        # The "M" on its forehead and stripes back over its crown.
        if ly > 0.04 and math.sin(lx * 70) > 0.55 and lz > -0.05:
            return 1
        if lz < -0.02 and math.sin(lz * 50) > 0.6:
            return 1
        return 0
    paint(skull, [TABBY, STRIPE, WHITE], head_paint)
    parts = [skull, ellipsoid_mesh(H(0, -0.03, 0.17), 0.022, (1.3, 0.8, 0.8), PINK)]
    for s in (-1, 1):
        parts += eye(H(s * 0.068, 0.03, 0.14), 0.036, GREEN, slit=True)
        # Ears: tabby cones with pink inside, turned out a little.
        outer = cylinder(0.068, 0.15, (0, 0, 0), TABBY, axis="Y", verts=20, r2=0.004)
        inner = cylinder(0.045, 0.11, (0, -0.012, 0), PINK, axis="Y", verts=20, r2=0.003)
        for o, k, ahead in ((outer, 0.55, 0.0), (inner, 0.35, 0.026)):
            for v in o.data.vertices:
                v.co.y = v.co.y * k - ahead
            o.data.update()
            ear = o
            # Turn ( z, about game z ) and move to the head.
            a = s * -0.3
            for v in ear.data.vertices:
                x, y = v.co.x, v.co.z
                v.co.x, v.co.z = x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a)
            p = g(*H(s * 0.1, 0.15, -0.01))
            for v in ear.data.vertices:
                v.co += p
            ear.data.update()
            parts.append(ear)
        for i in range(3):
            a = (i - 1) * 0.18
            start = H(s * 0.08, -0.055 + (i - 1) * 0.012, 0.13)
            end = (start[0] + s * 0.16 * math.cos(a), start[1] + 0.16 * math.sin(a) * -1 * s * s, start[2] - 0.05)
            parts.append(tube(start, end, 0.0022, WHITE))
    nodes.append(node("cat-head", parts, pivot=head_at))

    tip = bent([(0.26, 0.035, 0.12), (0.23, 0.075, 0.2), (0.18, 0.155, 0.22)], 0.038, TABBY, smooth=True, resolution=3)
    soft(tip)
    paint(tip, [TABBY, STRIPE], lambda x, y, z: 1 if math.sin(y * 60) > 0.3 else 0)
    end = ellipsoid_mesh((0.18, 0.155, 0.22), 0.026, (1, 1, 1), STRIPE)
    nodes.append(node("cat-tail", [tip, end], pivot=(0.26, 0.035, 0.12)))
    return nodes


# --- the robo-pup ------------------------------------------------------------------------------------

def bot():
    nodes = []
    parts = []
    parts.append(box((0.48, 0.26, 0.58), (0, 0.33, 0), SHELL, bevel=0.09, segs=4))
    parts.append(box((0.5, 0.05, 0.6), (0, 0.32, 0), TRIM, bevel=0.02, segs=2))
    parts.append(box((0.42, 0.08, 0.5), (0, 0.2, 0), DARK, bevel=0.03, segs=2))
    # Panel lines and vents on its back, headlights, the red light behind.
    parts.append(box((0.3, 0.012, 0.3), (0, 0.465, -0.05), DARK, bevel=0.004))
    for k in range(4):
        parts.append(box((0.22, 0.01, 0.02), (0, 0.47, -0.12 + k * 0.045), SHELL, bevel=0.003))
    for s in (-1, 1):
        parts.append(ellipsoid_mesh((s * 0.15, 0.36, 0.29), 0.03, (1, 1, 0.5), GLOW))
        parts.append(cylinder(0.042, 0.012, (s * 0.15, 0.36, 0.288), DARK, axis="Z", verts=16))
    parts.append(ellipsoid_mesh((0, 0.38, -0.29), 0.025, (1, 1, 0.5), RED))
    # Tracks down each side: a rounded belt with treads.
    for s in (-1, 1):
        parts.append(box((0.1, 0.18, 0.6), (s * 0.27, 0.11, 0), DARK, bevel=0.07, segs=4))
        for k in range(13):
            z = -0.27 + k * 0.045
            parts.append(box((0.104, 0.012, 0.016), (s * 0.27, 0.007, z), DARK))
            parts.append(box((0.104, 0.012, 0.016), (s * 0.27, 0.213, z), DARK))
    # The neck.
    parts.append(cylinder(0.05, 0.12, (0, 0.5, 0.1), DARK, axis="Y", verts=16, r2=0.07))
    for k in range(3):
        parts.append(cylinder(0.062 - k * 0.004, 0.012, (0, 0.47 + k * 0.035, 0.1), TRIM, axis="Y", verts=16))
    nodes.append(node("bot-body", parts))

    i = 0
    for s in (-1, 1):
        for z in (-0.2, 0, 0.2):
            hub = (s * 0.33, 0.1, z)
            w = [lathe([(0.0, -0.015), (0.065, -0.015), (0.07, -0.01), (0.07, 0.01), (0.065, 0.015), (0.0, 0.015)], TRIM, 24, "wheel", axis="X")]
            xf(w[0], hub)
            w.append(box((0.02, 0.11, 0.032), (hub[0] + s * 0.016, hub[1], hub[2]), DARK, bevel=0.005))
            w.append(cylinder(0.02, 0.036, hub, DARK, axis="X", verts=12))
            nodes.append(node(f"bot-wheel-{i}", w, pivot=hub))
            i += 1

    head_at = (0, 0.68, 0.12)
    hx, hy, hz = head_at
    H = lambda x, y, z: (hx + x, hy + y, hz + z)
    parts = [box((0.4, 0.3, 0.3), H(0, 0, 0), SHELL, bevel=0.08, segs=4)]
    parts.append(box((0.32, 0.19, 0.04), H(0, 0, 0.14), SCREEN, bevel=0.035, segs=3))
    # A smile under the eyes, ear discs with a glowing ring.
    parts.append(bent([H(-0.04, -0.045, 0.162), H(0, -0.06, 0.162), H(0.04, -0.045, 0.162)], 0.007, GLOW, smooth=True))
    for s in (-1, 1):
        parts.append(cylinder(0.07, 0.04, H(s * 0.21, 0, 0), TRIM, axis="X", verts=24))
        ring = lathe([(0.042, -0.006), (0.058, -0.006), (0.058, 0.006), (0.042, 0.006)], GLOW, 24, "ring", axis="X")
        xf(ring, H(s * 0.232, 0, 0))
        parts.append(ring)
    nodes.append(node("bot-head", parts, pivot=head_at))

    eyes = []
    for s in (-1, 1):
        eyes.append(ellipsoid_mesh(H(s * 0.07, 0.01, 0.162), 0.035, (1, 1.3, 0.2), GLOW))
    nodes.append(node("bot-eyes", eyes, pivot=H(0, 0, 0.162)))
    ant = [cylinder(0.012, 0.22, H(0.08, 0.26, -0.04), DARK, axis="Y", verts=10), ellipsoid_mesh(H(0.08, 0.39, -0.04), 0.035, (1, 1, 1), RED)]
    ant.append(cylinder(0.025, 0.02, H(0.08, 0.155, -0.04), TRIM, axis="Y", verts=12))
    nodes.append(node("bot-antenna", ant, pivot=H(0.08, 0.15, -0.04)))
    return nodes


groups = [pup(), cat(), bot()]
nodes = [o for group in groups for o in group]
# Baked apart (each moved aside for it), so one pet's not shaded by the others standing in it.
for k, group in enumerate(groups):
    for o in group:
        o.location.x += (k - 1) * 3
bake_ao(nodes, samples=64, floor=0.5, distance=0.12, ground_size=12)
for k, group in enumerate(groups):
    for o in group:
        o.location.x -= (k - 1) * 3
export(os.path.join(OUT, "pets.glb"), nodes)

if os.environ.get("PREVIEW"):
    for k, group in enumerate(groups):
        for o in group:
            o.location.x += (k - 1) * 1.1
    cam = studio()
    shoot(cam, os.path.join(OUT, "pets.png"), (1.2, 1.3, 3.2), (0, 0.4, 0), lens=40)

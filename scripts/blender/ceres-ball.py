"""The giant ball you push round Ceres (src/drive-app/ball-roll.js), made in Blender.

    ~/bl/bin/python scripts/blender/ceres-ball.py OUT_DIR

Writes OUT_DIR/ceres-ball.glb (one node, 'ball', centred on its middle, RADIUS m) and two
preview renders. Pack it for the game with node scripts/pack-ceres-ball.mjs OUT_DIR/ceres-ball.glb.

Our own look: an icy white shell, three dark rubber ribs round it at right angles (so its roll
reads from any side), six glowing teal studs where they cross, and a thin ring on each panel.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
from lib import export, join, link, mat, reset, shoot, smooth, studio  # noqa: E402

RADIUS = 2.6
OUT = sys.argv[-1] if len(sys.argv) > 1 and not sys.argv[-1].endswith(".py") else "."

reset()
shell_mat = mat("shell", 0xe7eef3, rough=0.42)
rib_mat = mat("rib", 0x262c34, rough=0.8)
glow_mat = mat("glow", 0x2fe6c8, rough=0.3, emit=0x2fe6c8, strength=3.0)

parts = []

# The shell: a fine icosphere, its eight panels between the ribs bulging a touch, each with a thin ring.
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4, radius=RADIUS)
shell = bpy.context.active_object
shell.name = "shell"
shell.data.materials.append(shell_mat)
for v in shell.data.vertices:
    p = v.co.normalized()
    # How far into a panel (away from all three ribs' planes): 0 on a rib, about 0.58 in the middle.
    inner = min(abs(p.x), abs(p.y), abs(p.z))
    v.co = p * RADIUS * (1 + 0.018 * min(1.0, inner / 0.45))
smooth(shell, 60)
parts.append(shell)

# The ribs: three tori, at right angles.
for rot in [(0, 0, 0), (math.pi / 2, 0, 0), (0, math.pi / 2, 0)]:
    bpy.ops.mesh.primitive_torus_add(major_radius=RADIUS * 1.004, minor_radius=0.11, major_segments=96, minor_segments=10, rotation=rot)
    rib = bpy.context.active_object
    rib.data.materials.append(rib_mat)
    smooth(rib, 60)
    parts.append(rib)

# The studs: where the ribs cross (the six ends of the axes).
for axis in [(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)]:
    bpy.ops.mesh.primitive_cylinder_add(radius=0.34, depth=0.16, vertices=24)
    stud = bpy.context.active_object
    direction = __import__("mathutils").Vector(axis)
    stud.rotation_euler = direction.to_track_quat("Z", "Y").to_euler()
    stud.location = direction * (RADIUS + 0.06)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.object.modifier_add(type="BEVEL")
    stud.modifiers[-1].width = 0.05
    stud.modifiers[-1].segments = 2
    bpy.ops.object.modifier_apply(modifier=stud.modifiers[-1].name)
    stud.data.materials.append(glow_mat)
    smooth(stud, 40)
    parts.append(stud)

# A thin ring in the middle of each of the eight panels.
for sx in (-1, 1):
    for sy in (-1, 1):
        for sz in (-1, 1):
            direction = __import__("mathutils").Vector((sx, sy, sz)).normalized()
            bpy.ops.mesh.primitive_torus_add(major_radius=0.75, minor_radius=0.06, major_segments=40, minor_segments=6)
            ring = bpy.context.active_object
            ring.rotation_euler = direction.to_track_quat("Z", "Y").to_euler()
            # Sunk so it sits on the curved shell.
            ring.location = direction * (RADIUS * 1.018 - 0.07)
            bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
            ring.data.materials.append(rib_mat)
            smooth(ring, 60)
            parts.append(ring)

ball = join(parts, "ball")
os.makedirs(OUT, exist_ok=True)
export(os.path.join(OUT, "ceres-ball.glb"), [ball])

if "--no-renders" not in sys.argv:
    cam = studio(target=(0, RADIUS, 0), size=8)
    ball.location = (0, 0, RADIUS)
    ball.rotation_euler = (0.35, 0.2, 0.6)
    shoot(cam, os.path.join(OUT, "ball-render.png"), eye=(7, 4.2, 9), target=(0, RADIUS, 0), lens=45)

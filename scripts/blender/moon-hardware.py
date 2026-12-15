"""The Moon's robotic landers and rovers (src/drive-app/hardware.js), modelled in Blender to the code's
sizes and places so they drop in where the code's boxes were: Lunokhod, the Apollo Lunar Roving
Vehicle, Surveyor, the Luna landers (Luna 9's ball, the sample-return stage of Luna 16, 20 and 24 and
the stage that carried Lunokhod), Chang'e 3/4 and 5/6, Yutu and Yutu-2, Vikram and Pragyan, and SLIM
on its nose. Front toward -z, the ground at y 0.

    python scripts/blender/moon-hardware.py OUT_DIR <id>     (one process each)
    node scripts/pack-ride-art.mjs OUT_DIR/hw-<id>.glb

ids: lunokhod lrv surveyor luna-9 luna-16 luna-17 change-4 yutu-2 change-5 vikram pragyan slim.
Node: body.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import bake_ao, bent, box, cylinder, export, g, lathe, link, mat, node, reset, shoot, sphere, studio, tube
from hw import corner_leg, crinkled, dish, foil_box, foil_prism, materials, mesh_wheel, solar, solid_wheel, strut_leg, xf
import bmesh
import bpy

OUT, ID = sys.argv[-2], sys.argv[-1]
reset()
M = materials()


def helix(base, height, r, turns, material, wire=0.008):
    pts = []
    for i in range(turns * 12 + 1):
        a = 2 * math.pi * i / 12
        pts.append((base[0] + r * math.cos(a), base[1] + height * i / (turns * 12), base[2] + r * math.sin(a)))
    return bent(pts, wire, material, smooth=False)


def rocker_bogie(side, xs, zs, wy, top_y, r):
    """A rover's rocker-bogie down one side: a rocker from the body to the front wheel and the bogie,
    the bogie to the middle and back wheels."""
    x = side * xs
    pivot = (x, top_y, 0.1 * zs[2])
    bogie = (x, wy + r * 1.3, (zs[1] + zs[2]) / 2)
    out = [tube(pivot, (x, wy + 0.02, zs[0]), r * 0.14, M["alu"]), tube(pivot, bogie, r * 0.14, M["alu"])]
    out += [tube(bogie, (x, wy + 0.02, zs[1]), r * 0.12, M["alu"]), tube(bogie, (x, wy + 0.02, zs[2]), r * 0.12, M["alu"])]
    out.append(cylinder(r * 0.25, r * 0.4, pivot, M["dark"], axis="X", verts=12))
    return out


def lunokhod():
    p = []
    # The tub: a deep magnesium bath, wider at the top, a lip round its rim; the instrument deck on it.
    tub = lathe([(0.0, 0.56), (0.55, 0.57), (0.78, 0.61), (0.9, 0.72), (0.98, 0.9), (1.03, 1.1), (1.06, 1.24), (1.09, 1.26), (1.09, 1.3), (0.0, 1.3)], M["alu"], 48, "tub", axis="Y")
    xf(tub, scale=(1, 1, 1.25))
    p.append(tub)
    lip = lathe([(1.04, 1.24), (1.11, 1.25), (1.11, 1.31), (1.03, 1.32)], M["silver"], 48, "lip", axis="Y")
    xf(lip, scale=(1, 1, 1.25))
    p.append(lip)
    # A dark radiator band round the tub's upper wall.
    band = lathe([(1.045, 1.12), (1.065, 1.13), (1.07, 1.2), (1.05, 1.21)], M["dark"], 48, "band", axis="Y")
    xf(band, scale=(1, 1, 1.25))
    p.append(band)
    # The lid, opened back on its hinge at the rear like a clam: silver outside, solar cells inside.
    lid = lathe([(0.0, 0.18), (0.5, 0.16), (0.85, 0.1), (1.05, 0.02), (1.08, 0.0), (1.02, -0.01), (0.0, -0.01)], M["silver"], 48, "lid", axis="Y")
    xf(lid, scale=(1, 1, 1.25))
    parts = [lid] + solar(1.55, 2.05, (0, -0.02, 0), (math.pi, 0, 0), M, cells=(8, 10))
    for o in parts:
        xf(o, (0, 0, -1.25))
        xf(o, (0, 1.3, 1.3), (1.75, 0, 0))
    p += parts
    p.append(cylinder(0.05, 1.6, (0, 1.3, 1.3), M["grey"], axis="X", verts=12))
    for s in (-1, 1):
        p.append(tube((s * 0.6, 1.3, 1.3), (s * 0.55, 1.6, 1.62), 0.025, M["grey"]))
    # Eight wire-mesh wheels on the frame, each with its motor drum.
    p.append(box((1.5, 0.08, 2.1), (0, 0.45, 0), M["grey"], bevel=0.02))
    for x in (-0.82, 0.82):
        for z in (-0.9, -0.3, 0.3, 0.9):
            p += mesh_wheel(0.255, 0.2, (x, 0.255, z), M, chevrons=12, spokes=6)
            p.append(cylinder(0.08, 0.22, (x * 0.8, 0.255, z), M["dark"], axis="X", verts=14))
            p.append(tube((x * 0.6, 0.45, z), (x * 0.75, 0.3, z), 0.03, M["grey"]))
    # The odometer's ninth wheel, trailing behind.
    p += solid_wheel(0.1, 0.04, (0, 0.1, 1.45), M, grousers=8)
    p.append(tube((0, 0.45, 1.05), (0, 0.12, 1.45), 0.015, M["grey"]))
    # The face: two TV cameras' ports and the French laser reflector between them.
    for s in (-1, 1):
        cam = cylinder(0.08, 0.14, (s * 0.32, 1.0, -1.25), M["dark"], axis="Z", verts=16)
        p.append(cam)
        p.append(cylinder(0.05, 0.02, (s * 0.32, 1.0, -1.325), M["glass"], axis="Z", verts=16))
    p.append(box((0.44, 0.18, 0.06), (0, 1.12, -1.3), M["dark"], bevel=0.01))
    for i in range(4):
        for j in range(2):
            p.append(cylinder(0.035, 0.02, (-0.15 + i * 0.1, 1.08 + j * 0.08, -1.335), M["mirror"], axis="Z", verts=10))
    # The panoramic cameras up each side, the pencil antenna, the cone antenna, the helical antenna.
    for s in (-1, 1):
        p.append(cylinder(0.05, 0.5, (s * 0.95, 1.05, -0.75), M["dark"], axis="Y", verts=14))
        p.append(cylinder(0.055, 0.04, (s * 0.95, 1.31, -0.75), M["silver"], axis="Y", verts=14))
    p.append(tube((0.55, 1.3, -0.45), (0.55, 2.75, -0.45), 0.012, M["silver"]))
    p.append(cylinder(0.04, 0.12, (0.55, 1.36, -0.45), M["dark"], axis="Y", verts=10))
    p.append(tube((-0.5, 1.3, -0.55), (-0.5, 1.45, -0.55), 0.02, M["silver"]))
    p.append(cylinder(0.16, 0.38, (-0.5, 1.62, -0.55), M["silver"], axis="Y", verts=20, r2=0.02))
    p.append(tube((-0.45, 1.3, 0.25), (-0.45, 1.55, 0.25), 0.02, M["silver"]))
    p.append(helix((-0.45, 1.55, 0.25), 0.55, 0.06, 6, M["silver"]))
    return p


def fender(x, z, r, w):
    """An LRV fender: a grey arc over the wheel's top and its front and back."""
    bm = bmesh.new()
    rows = []
    for i in range(15):
        a = math.radians(15 + 150 * i / 14)
        rr = r + 0.07
        rows.append([bm.verts.new(g(x + s * w / 2, r + rr * math.sin(a), z + rr * math.cos(a))) for s in (-1, 1)])
    for i in range(14):
        bm.faces.new((rows[i][0], rows[i][1], rows[i + 1][1], rows[i + 1][0]))
    me = bpy.data.meshes.new("fender")
    bm.to_mesh(me)
    o = link(bpy.data.objects.new("fender", me))
    me.materials.append(mat("fender", 0x5d6773, 0.6, 0.2))
    sol = o.modifiers.new("solid", "SOLIDIFY")
    sol.thickness = 0.02
    from lib import apply_mods
    return apply_mods(o)


def lrv():
    p = []
    web = mat("webbing", 0x7d8ea3, 0.85, 0.0)
    X, Z, R, W = 0.95, 1.15, 0.41, 0.23
    # The chassis: an aluminium floor and its tube frame, the three sections hinged to fold.
    p.append(box((1.25, 0.04, 2.6), (0, 0.6, 0), M["alu"], bevel=0.01))
    for s in (-1, 1):
        p.append(tube((s * 0.64, 0.62, -1.4), (s * 0.64, 0.62, 1.4), 0.03, M["alu"]))
        p.append(tube((s * 0.64, 0.62, -Z), (s * (X - 0.1), R, -Z), 0.03, M["alu"]))
        p.append(tube((s * 0.64, 0.62, Z), (s * (X - 0.1), R, Z), 0.03, M["alu"]))
        p.append(tube((s * 0.64, 0.5, -Z + 0.25), (s * (X - 0.1), R, -Z), 0.025, M["alu"]))
        p.append(tube((s * 0.64, 0.5, Z - 0.25), (s * (X - 0.1), R, Z), 0.025, M["alu"]))
    for z in (-1.4, -0.5, 0.5, 1.4):
        p.append(tube((-0.64, 0.62, z), (0.64, 0.62, z), 0.025, M["alu"]))
    # The wheels: wire mesh with titanium chevrons, hub motors; the fenders over them.
    for x in (-X, X):
        for z in (-Z, Z):
            p += mesh_wheel(R, W, (x, R, z), M, chevrons=18, mesh="grey", spokes=0)
            p.append(cylinder(R * 0.45, W * 0.6, (x - math.copysign(0.05, x), R, z), M["dark"], axis="X", verts=18))
            p.append(fender(x, z, R, W + 0.06))
    # Two seats: tube frames with webbing, footrests, the hand controller between them.
    for x in (-0.33, 0.33):
        p.append(box((0.48, 0.03, 0.45), (x, 0.78, 0.15), web, bevel=0.01))
        p.append(box((0.48, 0.42, 0.03), (x, 1.0, 0.4), web, bevel=0.01, rot=(-0.25, 0, 0)))
        for s in (-1, 1):
            p.append(tube((x + s * 0.24, 0.62, -0.05), (x + s * 0.24, 0.78, 0.38), 0.015, M["alu"]))
            p.append(tube((x + s * 0.24, 0.78, 0.38), (x + s * 0.24, 1.2, 0.46), 0.015, M["alu"]))
        p.append(tube((x - 0.2, 0.68, -0.55), (x + 0.2, 0.68, -0.55), 0.015, M["alu"]))
    p.append(box((0.12, 0.12, 0.2), (0, 0.8, -0.1), M["dark"], bevel=0.01))
    p.append(tube((0, 0.86, -0.12), (0, 1.0, -0.12), 0.012, M["silver"]))
    p.append(tube((-0.05, 1.0, -0.12), (0.05, 1.0, -0.12), 0.012, M["silver"]))
    # The console up front, the batteries under their dust covers, the cameras and antennas.
    p.append(box((0.4, 0.3, 0.1), (0, 1.0, -0.55), M["grey"], bevel=0.015, rot=(0.3, 0, 0)))
    p.append(box((0.3, 0.18, 0.02), (0, 1.02, -0.6), M["dark"], rot=(0.3, 0, 0)))
    p.append(tube((0, 0.62, -0.5), (0, 0.88, -0.55), 0.02, M["alu"]))
    p.append(box((1.0, 0.18, 0.5), (0, 0.72, -1.1), M["white"], bevel=0.02))
    p.append(box((0.9, 0.02, 0.42), (0, 0.82, -1.1), M["mirror"]))
    p.append(tube((-0.45, 0.8, -1.15), (-0.45, 1.75, -1.15), 0.02, M["silver"]))
    p += dish(0.45, 0.12, (-0.45, 1.78, -1.15), (-0.9, 0, 0.3), M, "white", ribs=10)
    p.append(tube((0.45, 0.8, -1.2), (0.45, 1.3, -1.2), 0.02, M["silver"]))
    p.append(box((0.16, 0.16, 0.26), (0.45, 1.38, -1.25), M["white"], bevel=0.02))
    p.append(cylinder(0.05, 0.08, (0.45, 1.38, -1.4), M["glass"], axis="Z", verts=14))
    p.append(tube((0.3, 0.8, -1.25), (0.3, 1.25, -1.25), 0.012, M["silver"]))
    p.append(helix((0.3, 1.25, -1.25), 0.35, 0.04, 5, M["silver"], wire=0.006))
    # The tool pallet at the back, with its bags.
    p.append(box((0.9, 0.5, 0.06), (0, 0.9, 1.25), M["alu"], bevel=0.01))
    p.append(box((0.35, 0.3, 0.2), (-0.2, 0.85, 1.38), mat("bag", 0xd8d4c8, 0.9), bevel=0.04))
    p.append(box((0.25, 0.35, 0.18), (0.25, 0.88, 1.38), mat("bag", 0xd8d4c8, 0.9), bevel=0.04))
    return p


def surveyor():
    p = []
    # The triangular frame of aluminium tubes, its legs at the corners.
    corners = []
    for i in range(3):
        a = i / 3 * math.pi * 2 + math.pi / 6
        corners.append((math.cos(a), math.sin(a)))
    for y in (0.6, 1.45):
        for i in range(3):
            (ax, az), (bx, bz) = corners[i], corners[(i + 1) % 3]
            p.append(tube((ax * 0.65, y, az * 0.65), (bx * 0.65, y, bz * 0.65), 0.03, M["alu"]))
    for (ax, az) in corners:
        p.append(tube((ax * 0.65, 0.6, az * 0.65), (ax * 0.3, 1.45, az * 0.3), 0.03, M["alu"]))
        p.append(tube((ax * 0.65, 0.6, az * 0.65), (ax * 0.65, 1.45, az * 0.65), 0.03, M["alu"]))
        top = (ax * 0.65, 0.7, az * 0.65)
        foot = (ax * 2.1, 0.12, az * 2.1)
        side = (-az, 0, ax)
        braces = [(ax * 0.65 + side[0] * 0.45, 0.6, az * 0.65 + side[2] * 0.45), (ax * 0.65 - side[0] * 0.45, 0.6, az * 0.65 - side[2] * 0.45)]
        p += strut_leg(top, foot, M, pad=0.2, upper="alu", braces=braces)
        # A vernier engine's bell by each leg, and its crushable block under the frame.
        p.append(lathe([(0.03, 0.55), (0.05, 0.48), (0.09, 0.38)], M["dark"], 16, "vernier", axis="Y"))
        xf(p[-1], (ax * 0.5, 0, az * 0.5))
        p.append(box((0.22, 0.1, 0.22), (ax * 0.45, 0.32, az * 0.45), M["alu"], bevel=0.02))
    # The two thermal compartments (white, mirrored tops) and the TV camera with its mirror hood.
    p += foil_box((0.45, 0.4, 0.45), (0.45, 1.68, 0.0), M["white"], depth=0.008)
    p.append(box((0.45, 0.02, 0.45), (0.45, 1.89, 0.0), M["mirror"]))
    p += foil_box((0.35, 0.35, 0.35), (-0.35, 1.65, 0.3), M["white"], depth=0.008)
    p.append(box((0.35, 0.02, 0.35), (-0.35, 1.835, 0.3), M["mirror"]))
    p.append(cylinder(0.09, 0.45, (-0.3, 1.7, -0.35), M["white"], axis="Y", verts=16))
    p.append(cylinder(0.11, 0.18, (-0.3, 2.0, -0.35), M["silver"], axis="Y", verts=16))
    p.append(box((0.16, 0.02, 0.14), (-0.3, 2.06, -0.44), M["mirror"], rot=(0.8, 0, 0)))
    # The mast: the solar panel and the flat high-gain antenna on top; two omni antennas on booms.
    p.append(tube((0, 1.45, 0), (0, 3.0, 0), 0.035, M["alu"]))
    p += solar(0.86, 0.86, (0, 3.02, 0.05), (0.45, 0, 0), M, cells=(6, 6))
    p.append(box((0.95, 0.03, 0.95), (0, 2.72, -0.15), M["white"], bevel=0.01, rot=(-0.55, 0, 0)))
    p.append(tube((0, 2.72, 0), (0, 2.72, -0.1), 0.03, M["alu"]))
    for s in (-1, 1):
        end = (s * 1.1, 1.55, 0.35)
        p.append(tube((s * 0.4, 1.45, 0.2), end, 0.015, M["alu"]))
        p.append(cylinder(0.05, 0.16, (end[0], end[1] + 0.08, end[2]), M["white"], axis="Y", verts=12, r2=0.015))
    # The sample scoop's arm (Surveyor 3 and 7 had one), folded under the camera.
    p.append(tube((-0.1, 1.0, -0.6), (-0.4, 0.55, -1.2), 0.025, M["alu"]))
    p.append(box((0.08, 0.06, 0.13), (-0.42, 0.52, -1.26), M["alu"], bevel=0.01))
    return p


def luna9():
    p = []
    # The ball, its four petals opened out, the camera's turret on top, four whip antennas.
    p.append(sphere(0.29, (0, 0.35, 0), M["silver"], segs=32, rings=18))
    p.append(lathe([(0.0, 0.6), (0.06, 0.6), (0.07, 0.68), (0.06, 0.72), (0.0, 0.73)], M["dark"], 18, "turret", axis="Y"))
    p.append(box((0.07, 0.04, 0.02), (0.07, 0.69, 0), M["mirror"], rot=(0, 0, 0.6)))
    for i in range(4):
        a = i / 4 * math.pi * 2
        c, s = math.cos(a), math.sin(a)
        petal = box((0.32, 0.025, 0.55), (0, 0, 0), M["silver"], bevel=0.01)
        xf(petal, (0, 0, 0), (0.2, 0, 0))
        xf(petal, (c * 0.45, 0.1, s * 0.45), (0, -a + math.pi / 2, 0))
        p.append(petal)
        p.append(tube((c * 0.17, 0.2, s * 0.17), (c * 0.45, 0.1, s * 0.45), 0.012, M["alu"]))
        b = a + 0.8
        p.append(tube((math.cos(b) * 0.2, 0.5, math.sin(b) * 0.2), (math.cos(b) * 0.55, 1.05, math.sin(b) * 0.55), 0.006, M["silver"]))
    p.append(cylinder(0.3, 0.06, (0, 0.33, 0), M["gold"], axis="Y", verts=32))
    return p


def luna_stage(ramps=False):
    p = []
    # Four spherical tanks and four cylindrical ones in a frame, the instrument bays under the deck.
    for x, z in ((-0.55, -0.55), (0.55, -0.55), (-0.55, 0.55), (0.55, 0.55)):
        p.append(sphere(0.45, (x, 1.0, z), M["alu"], segs=28, rings=16))
    for x, z in ((0, -0.9), (0, 0.9), (-0.9, 0), (0.9, 0)):
        p.append(cylinder(0.18, 0.75, (x, 0.95, z), M["silver"], axis="Y", verts=18))
    p.append(box((1.9, 0.1, 1.9), (0, 1.5, 0), M["grey"], bevel=0.02))
    p += foil_prism(8, 0.95, 1.55, 1.75, [M["gold"], M["amber"]], cap_top=M["dark"], turn=math.pi / 8)
    p.append(cylinder(0.35, 0.4, (0, 1.95, 0), M["gold"], axis="Y", verts=18))
    p.append(box((0.5, 0.2, 0.4), (0.55, 1.68, 0.6), M["white"], bevel=0.02))
    p.append(lathe([(0.12, 0.55), (0.2, 0.45), (0.3, 0.3)], M["dark"], 20, "bell", axis="Y"))
    for sx, sz in ((1, 1), (1, -1), (-1, 1), (-1, -1)):
        p += corner_leg(sx, sz, 0.9, 0.95, 2.0, M, pad=0.25, upper="alu")
    if ramps:
        for x in (-0.6, 0.6):
            for s in (-1, 1):
                p.append(box((0.04, 0.06, 2.0), (x + s * 0.28, 0.75, -1.9), M["alu"], rot=(0.7, 0, 0)))
            for k in range(7):
                t = (k - 3) / 3.3
                p.append(box((0.56, 0.02, 0.06), (x, 0.75 + math.sin(0.7) * t, -1.9 - math.cos(0.7) * t), M["alu"], rot=(0.7, 0, 0)))
    else:
        # The drill arm, swung down to the ground.
        p.append(tube((0.9, 1.5, 0), (1.8, 0.2, 0), 0.03, M["silver"]))
        p.append(cylinder(0.05, 0.3, (1.85, 0.25, 0), M["dark"], axis="Y", verts=12))
    return p


def change4(five=False):
    p = []
    if five:
        p += foil_prism(8, 1.6 / math.cos(math.pi / 8), 1.0, 2.0, [M["gold"], M["amber"], M["gold"], M["black"]], cap_bottom=M["dark"], turn=math.pi / 8)
        p.append(box((2.8, 0.06, 2.8), (0, 2.03, 0), M["silver"], bevel=0.01))
        legs, reach, pad, wing_x, wing = (1.1, 1.2), 2.6, 0.35, 2.8, (2.4, 1.3)
    else:
        p += foil_box((2.2, 1.3, 2.2), (0, 1.55, 0), M["gold"], sides=[M["gold"], M["gold"], M["silver"], M["dark"], M["amber"], M["black"]])
        p.append(box((2.25, 0.06, 2.25), (0, 2.23, 0), M["silver"], bevel=0.01))
        legs, reach, pad, wing_x, wing = (1.0, 1.2), 2.0, 0.3, 1.95, (1.6, 1.0)
    p.append(lathe([(0.15, 0.9), (0.22, 0.75), (0.35, 0.55)], M["dark"], 24, "bell", axis="Y"))
    for sx, sz in ((1, 1), (1, -1), (-1, 1), (-1, -1)):
        p += corner_leg(sx, sz, legs[0], legs[1], reach, M, pad=pad)
    for side in (-1, 1):
        p += solar(*wing, (side * wing_x, 2.3 if not five else 2.1, 0), (0, 0, side * (0.35 if not five else 0.25)), M, cells=(8, 5))
        p.append(tube((side * (wing_x - wing[0] / 2), 2.05, 0), (side * legs[0] * 1.05, 1.95, 0), 0.03, M["silver"]))
    if five:
        # The drill and the scoop arm, and China's flag.
        p.append(tube((1.2, 1.8, -1.0), (2.0, 0.3, -2.0), 0.04, M["silver"]))
        p.append(tube((-1.2, 1.9, -0.9), (-1.6, 2.4, -1.6), 0.035, M["alu"]))
        p.append(tube((-1.6, 2.4, -1.6), (-2.0, 1.6, -2.1), 0.03, M["alu"]))
        p.append(box((0.2, 0.15, 0.2), (-2.05, 1.5, -2.15), M["grey"], bevel=0.02))
        p.append(tube((-0.6, 2.05, 0.6), (-0.6, 3.05, 0.6), 0.015, M["silver"]))
        p.append(tube((-0.6, 3.03, 0.6), (0.3, 3.03, 0.6), 0.01, M["silver"]))
        flag = box((0.9, 0.6, 0.01), (-0.15, 2.72, 0.6), mat("flag-red", 0xde2910, 0.85))
        p.append(flag)
        for (fx, fy, r) in ((0.17, 0.27, 0.1), (0.33, 0.1, 0.03), (0.4, 0.2, 0.03), (0.4, 0.35, 0.03), (0.33, 0.45, 0.03)):
            p.append(star((-0.6 + fx * 0.9, 3.02 - fy * 0.6, 0.6 + 0.008), r))
    else:
        # The mast with its cameras, the radio antennas, and the ramps Yutu rolled down.
        p.append(tube((0.6, 2.26, 0.6), (0.6, 3.35, 0.6), 0.04, M["silver"]))
        p.append(box((0.36, 0.18, 0.2), (0.6, 3.45, 0.6), M["white"], bevel=0.02))
        for s in (-1, 1):
            p.append(cylinder(0.04, 0.06, (0.6 + s * 0.1, 3.45, 0.49), M["glass"], axis="Z", verts=12))
        for k in range(3):
            a = k / 3 * math.pi * 2 + 0.4
            p.append(tube((-0.6, 2.26, 0.6), (-0.6 + math.cos(a) * 2.2, 2.4, 0.6 + math.sin(a) * 2.2), 0.008, M["silver"]))
        p += dish(0.3, 0.08, (-0.7, 2.3, -0.6), (-0.5, 0, 0), M, "white")
        for x in (-0.3, 0.3):
            for s in (-1, 1):
                p.append(box((0.04, 0.05, 2.0), (x + s * 0.13, 0.6, -1.9), M["alu"], rot=(0.55, 0, 0)))
            p.append(box((0.26, 0.015, 2.0), (x, 0.6, -1.9), M["alu"], rot=(0.55, 0, 0)))
    return p


def star(at, r):
    bm = bmesh.new()
    vs = []
    for i in range(10):
        a = math.pi / 2 + i * math.pi / 5
        d = r if i % 2 == 0 else r * 0.4
        vs.append(bm.verts.new(g(at[0] + math.cos(a) * d, at[1] + math.sin(a) * d, at[2])))
    bm.faces.new(vs)
    me = bpy.data.meshes.new("star")
    bm.to_mesh(me)
    o = link(bpy.data.objects.new("star", me))
    me.materials.append(mat("flag-yellow", 0xffde00, 0.8))
    return o


def rover(body, wheel_r, xs, zs, wing, mast, M_body="gold", tilt_left=-0.25, tilt_right=0.2):
    """A small six-wheeled rover: a foil body, rocker-bogies, solar wings, a camera mast."""
    p = []
    w, h, l, y = body
    p += foil_box((w, h, l), (0, y, 0), M[M_body], depth=0.012, sides=[M["gold"], M["gold"], M["silver"], M["dark"], M["gold"], M["amber"]])
    for side in (-1, 1):
        p += rocker_bogie(side, xs, zs, wheel_r, y - h * 0.15, wheel_r)
        for z in zs:
            p += solid_wheel(wheel_r, wheel_r * 0.9, (side * xs, wheel_r, z), M, grousers=12)
    if wing:
        ww, wd, wy = wing
        p += solar(ww, wd, (-(w / 2 + ww / 2 - 0.05), wy, 0), (0, 0, tilt_left), M, cells=(5, 6))
        p += solar(ww, wd, ((w / 2 + ww / 2 - 0.05), wy + 0.05, 0), (0, 0, tilt_right), M, cells=(5, 6))
    if mast:
        mz, mh = mast
        p.append(tube((0, y + h / 2, mz), (0, y + h / 2 + mh, mz), 0.025, M["white"]))
        p.append(box((w * 0.4, 0.11, 0.12), (0, y + h / 2 + mh + 0.05, mz), M["white"], bevel=0.015))
        for s in (-1, 1):
            p.append(cylinder(0.03, 0.04, (s * w * 0.13, y + h / 2 + mh + 0.05, mz - 0.07), M["glass"], axis="Z", verts=12))
    return p


def yutu2():
    p = rover((1.0, 0.55, 1.4, 0.75), 0.15, 0.6, (-0.55, 0, 0.55), (0.9, 1.1, 1.05), (-0.5, 0.55))
    p += dish(0.16, 0.05, (0.25, 1.1, 0.5), (-0.4, 0, 0), M, "white")
    p.append(tube((0.25, 1.02, 0.5), (0.25, 1.1, 0.5), 0.02, M["silver"]))
    return p


def pragyan():
    p = rover((0.6, 0.35, 0.85, 0.45), 0.1, 0.38, (-0.33, 0, 0.33), None, None)
    p += solar(0.75, 0.9, (0, 0.85, 0.05), (-0.6, 0, 0), M, cells=(5, 6))
    p.append(tube((0, 0.63, 0.3), (0, 0.72, 0.4), 0.02, M["silver"]))
    p.append(box((0.25, 0.08, 0.08), (0, 0.75, -0.42), M["white"], bevel=0.01))
    for s in (-1, 1):
        p.append(cylinder(0.022, 0.03, (s * 0.07, 0.75, -0.47), M["glass"], axis="Z", verts=12))
    p.append(tube((-0.2, 0.62, -0.1), (-0.2, 0.8, -0.1), 0.012, M["silver"]))
    p.append(cylinder(0.04, 0.03, (-0.2, 0.81, -0.1), M["white"], axis="Y", verts=12))
    return p


def vikram():
    p = foil_box((2.0, 1.2, 2.0), (0, 1.4, 0), M["gold"], sides=[M["gold"], M["amber"], M["silver"], M["dark"], M["gold"], M["black"]])
    p += foil_box((1.6, 0.25, 1.6), (0, 2.12, 0), M["silver"], depth=0.01)
    p.append(lathe([(0.15, 0.8), (0.22, 0.65), (0.3, 0.5)], M["dark"], 24, "bell", axis="Y"))
    for sx, sz in ((1, 1), (1, -1), (-1, 1), (-1, -1)):
        p += corner_leg(sx, sz, 0.9, 1.05, 1.7, M, pad=0.28)
    p += solar(1.6, 1.1, (1.03, 1.4, 0), (0, 0, -math.pi / 2), M, cells=(8, 5))
    # On the top: the high-gain dish, the laser reflector, ChaSTE's probe, RAMBHA's booms.
    p += dish(0.32, 0.08, (-0.35, 2.3, 0.35), (-0.3, 0, 0.2), M, "white")
    p.append(lathe([(0.0, 2.25), (0.08, 2.25), (0.06, 2.32), (0.0, 2.34)], M["mirror"], 16, "lra", axis="Y"))
    p.append(tube((0.5, 2.25, -0.5), (0.5, 2.6, -0.5), 0.02, M["silver"]))
    p.append(tube((0.6, 1.9, -1.0), (0.75, 0.0, -1.2), 0.015, M["silver"]))
    for s in (-1, 1):
        p.append(tube((s * 0.8, 2.2, 0.8), (s * 1.5, 2.6, 1.4), 0.01, M["silver"]))
    for x in (-0.22, 0.22):
        p.append(box((0.04, 0.05, 1.6), (x, 0.55, -1.6), M["alu"], rot=(0.6, 0, 0)))
    p.append(box((0.44, 0.015, 1.6), (0, 0.55, -1.6), M["alu"], rot=(0.6, 0, 0)))
    return p


def slim():
    c = []
    # Upright first (its engines down), then tipped onto its nose as it lies.
    c += foil_box((1.7, 1.4, 1.6), (0, 1.5, 0), M["gold"], sides=[M["gold"], M["gold"], M["silver"], M["dark"], M["amber"], M["amber"]])
    for x in (-0.45, 0.45):
        c.append(sphere(0.45, (x, 0.55, 0), M["silver"], segs=28, rings=16))
    c.append(box((1.6, 0.08, 1.5), (0, 0.82, 0), M["grey"], bevel=0.02))
    c += solar(1.6, 2.2, (0.87, 1.2, 0), (0, 0, -math.pi / 2), M, cells=(8, 10))
    for x in (-0.3, 0.3):
        c.append(lathe([(0.08, 0.15), (0.12, 0.0), (0.2, -0.25)], M["dark"], 20, "bell", axis="Y"))
        xf(c[-1], (x, 0, 0))
    for x in (-0.7, 0.7):
        for z in (-0.65, 0.65):
            c.append(box((0.25, 0.22, 0.25), (x, -0.05, z), M["alu"], bevel=0.03))
            c.append(tube((x * 0.8, 0.1, z * 0.8), (x, 0.06, z), 0.025, M["alu"]))
    c.append(box((0.3, 0.25, 0.2), (0, 2.3, -0.5), M["white"], bevel=0.02))
    c.append(cylinder(0.06, 0.1, (0, 2.3, -0.62), M["glass"], axis="Z", verts=14))
    for o in c:
        xf(o, (0, 2.55, 0), (math.pi - 0.25, 0, 0))
    return c


BUILD = {
    "lunokhod": lunokhod, "lrv": lrv, "surveyor": surveyor, "luna-9": luna9,
    "luna-16": lambda: luna_stage(False), "luna-17": lambda: luna_stage(True),
    "change-4": lambda: change4(False), "change-5": lambda: change4(True),
    "yutu-2": yutu2, "pragyan": pragyan, "vikram": vikram, "slim": slim,
}

nodes = [node("body", BUILD[ID](), angle=50)]
size = max(nodes[0].dimensions)
bake_ao(nodes, samples=64, floor=0.5, distance=min(0.8, size * 0.15), ground_size=30)
export(os.path.join(OUT, f"hw-{ID}.glb"), nodes)

if os.environ.get("PREVIEW"):
    cam = studio()
    shoot(cam, os.path.join(OUT, f"hw-{ID}.png"), (-size * 1.4, size * 0.7, -size * 1.7), (0, size * 0.3, 0), lens=40)

"""City Drive's submarine and what lies on the sea floor under it (src/drive-app/city/submarine.js):
the little research sub the boat turns into (its front along -z, as the rides'), with its propeller and its
glass nose apart; the wreck of a small side-wheel steamer, for the Beaver, which sank off Vancouver's
Prospect Point in 1892 (its bow along +z, broken amidships, y 0 the mud it lies in); a chest of
treasure; and a giant octopus.

    ~/bl/bin/python scripts/blender/submarine.py OUT_DIR [--shots]
    node scripts/pack-ride-art.mjs --light OUT_DIR/submarine.glb
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import *  # noqa: F401,F403
import shipyard
from shipyard import Hull, mesh, pipe, ring

random.seed(4)
OUT = sys.argv[1]
reset()

# --- the submarine -------------------------------------------------------------------------------
PAINT = mat("sub-paint", 0xF2701D, 0.32)
WHITE = mat("sub-white", 0xEDEFEA, 0.38)
DARK = mat("sub-dark", 0x22282D, 0.55)
STEEL = mat("sub-steel", 0x9AA3A8, 0.3, 0.8)
SEAT = mat("sub-seat", 0x2F3A44, 0.8)
SCREEN = mat("sub-screen", 0x0C2A30, 0.4, emit=0x37D6C8, strength=1.0)
LAMP = mat("sub-lamp", 0xFFF6DC, 0.3, emit=0xFFF2CC, strength=4.0)
GLASS = mat("sub-glass", 0xBFE6EA, 0.05, alpha=0.24)
RED = mat("sub-red", 0xC92A20, 0.4)


def along(o, y=0.0, z=0.0, sx=1.0, sy=1.0):
    """A lathe about X laid along z (its +x end to the stern, +z), moved up and along, squashed."""
    warp_mesh(o, lambda a, b, c: (c * sx, b * sy + y, a + z))
    return o


body = [(0.86, -1.55), (0.98, -1.4), (1.06, -1.0), (1.1, -0.3), (1.08, 0.5), (0.98, 1.2), (0.8, 1.8), (0.58, 2.3), (0.36, 2.65), (0.24, 2.82), (0.0, 2.86)]
hull = along(lathe(body, PAINT, 40, "hull"), sx=1.02, sy=1.0)
inside = along(lathe([(0.84, -1.55), (0.84, -0.75), (0.0, -0.72)], WHITE, 32, "cockpit"))
parts = [hull, inside]
# The white belt round it, the ring its dome is held by with its bolts, and a dark skirt.
parts += [along(lathe([(1.105, -0.62), (1.13, -0.6), (1.135, -0.36), (1.115, -0.34)], WHITE, 40, "belt"), sx=1.02)]
parts += [along(lathe([(0.84, -1.62), (0.97, -1.64), (1.02, -1.56), (1.02, -1.44), (0.97, -1.38)], STEEL, 40, "collar"), sx=1.02)]
for i in range(16):
    a = i / 16 * math.tau
    parts.append(cylinder(0.035, 0.05, (0.93 * 1.02 * math.cos(a), 0.93 * math.sin(a), -1.645), DARK, "Z", 6))
# The seat, the pilot's desk and its screens, seen through the dome.
parts += [box((0.62, 0.14, 0.5), (0, -0.42, -1.2), SEAT, 0.05), box((0.62, 0.66, 0.14), (0, -0.08, -0.9), SEAT, 0.05), box((0.34, 0.2, 0.1), (0, 0.32, -0.92), SEAT, 0.04)]
parts += [box((0.9, 0.06, 0.24), (0, -0.3, -1.62), DARK, 0.02, rot=(0.4, 0, 0)), box((0.3, 0.17, 0.02), (-0.18, -0.17, -1.66), SCREEN), box((0.3, 0.17, 0.02), (0.18, -0.17, -1.66), SCREEN)]
# The tower with its hatch, rail and mast.
tower = [(0.0, 1.62), (0.3, 1.62), (0.4, 1.57), (0.43, 1.46), (0.45, 1.1), (0.52, 0.9), (0.62, 0.8)]
t = lathe([(r, y) for r, y in tower], PAINT, 28, "tower", axis="Y")
warp_mesh(t, lambda x, y, z: (x * 0.86, y, z * 1.25 + 0.15))
parts.append(t)
parts += [cylinder(0.27, 0.07, (0, 1.65, 0.15), STEEL, "Y", 24), cylinder(0.05, 0.1, (0, 1.72, 0.15), DARK, "Y", 10)]
parts += [bent([(-0.14, 1.68, 0.15), (-0.14, 1.78, 0.15), (0.14, 1.78, 0.15), (0.14, 1.68, 0.15)], 0.018, STEEL, smooth=False)]
for s in (-1, 1):
    parts.append(bent([(s * 0.44, 1.36, -0.32), (s * 0.5, 1.4, 0.1), (s * 0.42, 1.36, 0.6)], 0.02, STEEL))
    parts.append(cylinder(0.1, 0.03, (s * 0.385, 1.3, 0.15), GLASS if False else DARK, "X", 18))
    parts.append(ring(0.11, 0.022, (s * 0.395, 1.3, 0.15), STEEL, "X", 18, 6))
parts += [tube((0, 1.55, 0.62), (0, 2.12, 0.7), 0.022, DARK), sphere(0.05, (0, 2.14, 0.7), RED, segs=10, rings=6)]
# Portholes down its sides.
for s in (-1, 1):
    for z, r in ((0.15, 1.1), (0.75, 1.05), (1.3, 0.96)):
        x = r * 1.02 * math.cos(0.12) * s
        parts.append(ring(0.17, 0.035, (x, 0.13, z), STEEL, "X", 20, 6))
        parts.append(cylinder(0.155, 0.05, (x - s * 0.03, 0.13, z), DARK, "X", 20))
# Side tanks with a white cap at each end, on struts, a thruster behind each.
for s in (-1, 1):
    tank = along(lathe([(0.0, -1.55), (0.13, -1.5), (0.22, -1.38), (0.26, -1.15), (0.27, 0.9), (0.24, 1.15), (0.15, 1.32), (0.0, 1.36)], WHITE, 20, "tank"))
    warp_mesh(tank, lambda x, y, z, s=s: (x + s * 1.18, y - 0.72, z + 0.25))
    parts.append(tank)
    parts.append(along(lathe([(0.275, -0.05), (0.285, -0.03), (0.285, 0.22), (0.275, 0.24)], PAINT, 20, "stripe")))
    warp_mesh(parts[-1], lambda x, y, z, s=s: (x + s * 1.18, y - 0.72, z + 0.1))
    for z in (-0.6, 0.75):
        parts.append(box((0.5, 0.07, 0.22), (s * 0.97, -0.55, z), DARK, 0.02, rot=(0, 0, s * 0.5)))
    # (A shrouded thruster, out on its own arm.)
    parts.append(box((0.5, 0.08, 0.16), (s * 1.12, 0.2, 1.45), DARK, 0.03))
    duct = along(lathe([(0.27, -0.2), (0.31, -0.22), (0.34, -0.1), (0.3, 0.2), (0.27, 0.2), (0.27, -0.2)], PAINT, 24, "duct"))
    warp_mesh(duct, lambda x, y, z, s=s: (x + s * 1.5, y + 0.2, z + 1.45))
    parts.append(duct)
    parts.append(cylinder(0.07, 0.3, (s * 1.5, 0.2, 1.45), DARK, "Z", 12))
    for k in range(4):
        a = k * math.pi / 2 + 0.4
        parts.append(box((0.24, 0.02, 0.08), (s * 1.5 + 0.14 * math.cos(a), 0.2 + 0.14 * math.sin(a), 1.45), STEEL, 0, rot=(0, 0, a)))
    # Its lamps, on brackets over the dome, and one low on each tank.
    parts.append(tube((s * 0.42, 0.86, -1.3), (s * 0.52, 1.1, -1.52), 0.03, DARK))
    parts.append(cylinder(0.13, 0.2, (s * 0.52, 1.13, -1.6), DARK, "Z", 18, r2=0.09))
    parts.append(cylinder(0.11, 0.02, (s * 0.52, 1.13, -1.705), LAMP, "Z", 18))
    parts.append(cylinder(0.09, 0.03, (s * 1.18, -0.72, -1.305), LAMP, "Z", 16))
    # Skids.
    parts.append(bent([(s * 0.72, -1.12, -1.3), (s * 0.72, -1.3, -1.05), (s * 0.72, -1.3, 1.2), (s * 0.72, -1.18, 1.5)], 0.055, DARK, smooth=False))
    for z in (-0.7, 0.8):
        parts.append(tube((s * 0.72, -1.3, z), (s * 0.62, -0.85, z), 0.04, DARK))
    # The arms: folded, with their claws.
    parts.append(bent([(s * 0.62, -0.78, -1.35), (s * 0.74, -0.92, -1.8), (s * 0.5, -0.86, -2.15)], 0.055, STEEL, smooth=False))
    parts.append(sphere(0.08, (s * 0.74, -0.92, -1.8), DARK, segs=10, rings=6))
    for d in (-1, 1):
        parts.append(bent([(s * 0.5, -0.86, -2.15), (s * 0.5 + d * 0.09, -0.86, -2.25), (s * 0.5 + d * 0.03, -0.86, -2.38)], 0.022, DARK, smooth=False))
# The tail: four fins and the ring round the propeller.
for k in range(4):
    a = k * math.pi / 2 + math.pi / 4
    fin = box((0.86, 0.07, 0.62), (0, 0, 0), PAINT, 0.03)
    warp_mesh(fin, lambda x, y, z, a=a: ((x + 0.62) * math.cos(a) - y * math.sin(a), (x + 0.62) * math.sin(a) + y * math.cos(a), z + 2.3 + (x + 0.43) * 0.42))
    parts.append(fin)
parts.append(along(lathe([(0.86, 2.62), (0.92, 2.58), (0.97, 2.72), (0.92, 3.1), (0.86, 3.1), (0.86, 2.62)], WHITE, 36, "ring")))
sub = node("sub", parts)
sub_glass = along(lathe([(0.0, -2.5), (0.2, -2.485), (0.42, -2.42), (0.62, -2.28), (0.78, -2.08), (0.86, -1.82), (0.87, -1.6)], GLASS, 36, "dome"), sx=1.02)
sub_glass = node("sub-glass", [sub_glass], angle=80)
blades = [along(lathe([(0.0, 2.8), (0.1, 2.82), (0.13, 2.92), (0.1, 3.04), (0.0, 3.1)], DARK, 16, "boss"))]
for k in range(5):
    a = k / 5 * math.tau
    blade = box((0.64, 0.025, 0.26), (0, 0, 0), STEEL, 0.01)

    def turn(x, y, z, a=a):
        t = (x + 0.32) / 0.64
        p = 0.95 - 0.6 * t
        wide = 0.55 + 0.75 * math.sin(math.pi * min(1, t * 0.8 + 0.2))
        yy, zz = y * math.cos(p) - z * wide * math.sin(p), y * math.sin(p) + z * wide * math.cos(p)
        r = 0.08 + (x + 0.32) * 1.16
        return (r * math.cos(a) - yy * math.sin(a), r * math.sin(a) + yy * math.cos(a), zz + 2.93)

    warp_mesh(blade, turn)
    blades.append(blade)
prop = node("sub-prop", blades, pivot=(0, 0, 2.93))

# --- the Beaver's wreck --------------------------------------------------------------------------
# About her real size: 31 m long, 6 m in the beam, 10 across her paddle boxes.
TIMBER = mat("wreck-timber", 0x5A4A36, 0.95)
PLANK = mat("wreck-plank", 0x6E5B41, 0.95)
IRON = mat("wreck-iron", 0x6B4A35, 0.9, 0.2)
GROWTH = mat("wreck-growth", 0x5F7448, 1.0)


def steamer():
    out = []
    lines = Hull(31, 6.2, (2.3, 1.9, 2.8), 1.9, plan=(0.45, 0.72, 2.4), water=(0.45, 0.7, 1.8, 0.94), stem=(0.05, 0.05))
    # Her sides, holed: planks in runs, with gaps where they've gone and ribs showing through.
    rows, cols = 9, 44
    for side in (1, -1):
        for r in range(rows):
            y0 = -1.7 + r * 0.46
            c = 0
            while c < cols:
                run_ = random.randint(3, 9)
                lost = random.random() < (0.12 + 0.05 * r + (0.55 if 17 < c < 27 else 0))
                if not lost:
                    verts, faces = [], []
                    n = min(run_, cols - c)
                    for i in range(n + 1):
                        u = 0.015 + (c + i) / cols * 0.965
                        s = lines.sheer(u)
                        for yy, off in ((y0, 0.05), (y0 + 0.43, 0.05), (y0 + 0.43, -0.05), (y0, -0.05)):
                            yy = min(yy, s)
                            deep = max(yy, lines.bottom(u) * 0.97)
                            verts.append((side * (max(0.02, lines.half(u, deep)) + off), deep, lines.z(u, deep)))
                    for i in range(n):
                        for k in range(4):
                            a, b = i * 4 + k, i * 4 + (k + 1) % 4
                            faces.append((a, b, b + 4, a + 4))
                    faces += [(0, 1, 2, 3), tuple(n * 4 + k for k in (3, 2, 1, 0))]
                    out.append(mesh("plank", verts, faces, GROWTH if random.random() < 0.16 else random.choice((PLANK, TIMBER)), angle=20))
                c += run_ + (0 if not lost else random.randint(0, 2))
        for i in range(17):
            u = 0.06 + i / 16 * 0.86
            top = lines.sheer(u) + random.choice((0.0, 0.0, 0.25, -0.5, -1.0))
            pts = []
            for k in range(7):
                yy = lines.bottom(u) * 0.95 + (top - lines.bottom(u) * 0.95) * k / 6
                pts.append((side * max(0.03, lines.half(u, min(yy, lines.sheer(u))) - 0.13), yy, lines.z(u, yy)))
            out.append(pipe(pts, 0.1, TIMBER, 4))
    # The keel, the stem and what's left of her deck.
    out.append(box((0.34, 0.3, 29), (0, -1.78, -0.4), TIMBER))
    out.append(pipe([(0, -1.6, lines.z(1, -1.6)), (0, 0.4, lines.z(1, 0.4)), (0, 3.1, lines.z(1, 2.8) + 0.2)], 0.17, TIMBER, 5))
    out.append(pipe([(0, 2.9, 15.0), (0, 3.9, 18.4)], 0.14, TIMBER, 6, r1=0.08))
    for i in range(52):
        u = 0.03 + i / 52 * 0.93
        if (0.38 < u < 0.58 and random.random() < 0.8) or random.random() < 0.3:
            continue
        s = lines.sheer(u) - 0.25
        w = lines.half(u, s) - 0.1
        cut = random.uniform(0.25, 1)
        side = random.choice((-1, 1))
        a, b = (-w, w * (2 * cut - 1)) if side < 0 else (w * (1 - 2 * cut), w)
        out.append(box((abs(b - a), 0.09, 0.44), ((a + b) / 2, s + random.uniform(-0.04, 0.02), lines.z(u, s)), random.choice((PLANK, PLANK, TIMBER, GROWTH)), rot=(0, 0, random.uniform(-0.04, 0.04))))
    # Her paddle wheels: one in its box, the other fallen flat beside her.
    def wheel(at, lean, broken):
        made = []
        cx, cy, cz = at

        def put(x, y, z):
            c, s = math.cos(lean), math.sin(lean)
            return (cx + x * c - y * s, cy + x * s + y * c, cz + z)

        for x in (-0.75, 0.75):
            for rad in (1.0, 1.95):
                pts = [put(x, rad * math.sin(k / 20 * math.tau), rad * math.cos(k / 20 * math.tau)) for k in range(broken + 1)]
                made.append(pipe(pts, 0.07, IRON, 5))
            for k in range(10):
                a = k / 10 * math.tau
                if k / 10 * 20 <= broken:
                    made.append(pipe([put(x, 0, 0), put(x, 2.05 * math.sin(a), 2.05 * math.cos(a))], 0.055, IRON, 4))
        for k in range(10):
            a = k / 10 * math.tau
            if k / 10 * 20 <= broken and random.random() < 0.85:
                c = [put(x, r_ * math.sin(a), r_ * math.cos(a)) for x, r_ in ((-0.8, 1.55), (0.8, 1.55), (0.8, 2.12), (-0.8, 2.12))]
                n = [put(x, r_ * math.sin(a + 0.04), r_ * math.cos(a + 0.04)) for x, r_ in ((-0.8, 1.55), (0.8, 1.55), (0.8, 2.12), (-0.8, 2.12))]
                made.append(mesh("float", c + n, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], PLANK, angle=20))
        made.append(pipe([put(-1.4, 0, 0), put(1.2, 0, 0)], 0.13, IRON, 8))
        return made

    out += wheel((4.0, 0.6, 1.2), 0.0, 20)
    out += wheel((-6.4, -1.45, -1.5), 1.35, 14)
    # The box over the standing wheel: a half round of boards, some gone.
    for k in range(13):
        a = k / 12 * math.pi
        if random.random() < 0.25:
            continue
        out.append(box((2.1, 0.07, 0.62), (4.05, 0.7 + 2.45 * math.sin(a), 1.2 + 2.45 * math.cos(a)), random.choice((PLANK, GROWTH, TIMBER)), rot=(math.pi / 2 - a, 0, 0)))
    # Her engine, her boiler and her tall thin funnel, down across the deck.
    boiler = lathe([(0.0, -1.9), (0.8, -1.85), (1.05, -1.6), (1.05, 1.6), (0.8, 1.85), (0.0, 1.9)], IRON, 20, "boiler")
    warp_mesh(boiler, lambda x, y, z: (z, y - 0.2, x - 3.4))
    out.append(boiler)
    out += [box((1.5, 1.6, 1.3), (0, -0.5, 1.2), IRON, 0.08), pipe([(0, 0.2, 1.2), (1.6, 0.6, 1.2), (2.9, 0.6, 1.2)], 0.14, IRON, 7), ring(0.85, 0.08, (-0.95, 0.4, 1.2), IRON, "X", 18, 6)]
    funnel = lathe([(0.48, -3.6), (0.52, -3.6), (0.46, 3.4), (0.62, 3.5), (0.62, 3.65), (0.42, 3.65), (0.42, -3.6)], IRON, 18, "funnel")
    warp_mesh(funnel, lambda x, y, z: (x * 0.78 + z * 0.62 + 1.2, y + 2.35 + x * 0.16, -x * 0.62 + z * 0.78 - 5.4))
    out.append(funnel)
    # A mast, snapped, and an anchor by the bow.
    out += [pipe([(0, -0.6, 8.6), (0.35, 4.2, 8.2)], 0.17, TIMBER, 7, r1=0.13), pipe([(0.6, 4.0, 8.1), (-3.2, 1.2, 4.0), (-5.2, -1.4, 1.9)], 0.13, TIMBER, 6, r1=0.07)]
    out += [pipe([(3.0, -1.4, 13.2), (3.7, -0.6, 14.9)], 0.1, IRON, 6), pipe([(2.1, -1.0, 13.5), (3.0, -1.55, 13.1), (3.8, -1.25, 12.8)], 0.1, IRON, 6), pipe([(3.35, -0.2, 14.9), (4.1, -1.0, 14.8)], 0.08, IRON, 5)]
    # Planks scattered in the mud.
    for _ in range(26):
        side = random.choice((-1, 1))
        out.append(box((random.uniform(1.2, 3.6), 0.09, 0.34), (side * random.uniform(3.4, 7.5), -1.72, random.uniform(-14, 13)), random.choice((PLANK, TIMBER, GROWTH)), rot=(random.uniform(-0.1, 0.1), random.uniform(0, 3), random.uniform(-0.12, 0.12))))
    return out


wreck = node("beaver", steamer())
# (Lifted so that y 0 is where the mud comes to.)
wreck.data.transform(Matrix.Translation(g(0, 1.35, 0)))

# --- the chest -----------------------------------------------------------------------------------
WOOD = mat("chest-wood", 0x6B4524, 0.85)
BAND = mat("chest-band", 0x7A6A3A, 0.5, 0.7)
GOLD = mat("chest-gold", 0xFFC53A, 0.28, 0.9, emit=0xFFB020, strength=0.35)
bits = [box((1.7, 0.1, 1.05), (0, 0.05, 0), WOOD, 0.02), box((1.7, 0.75, 0.09), (0, 0.42, -0.48), WOOD, 0.02), box((1.7, 0.75, 0.09), (0, 0.42, 0.48), WOOD, 0.02), box((0.09, 0.75, 0.9), (-0.8, 0.42, 0), WOOD, 0.02), box((0.09, 0.75, 0.9), (0.8, 0.42, 0), WOOD, 0.02)]
lid = lathe([(0.5, -0.85), (0.54, -0.85), (0.54, 0.85), (0.5, 0.85)], WOOD, 24, "lid")
warp_mesh(lid, lambda x, y, z: (x, max(0.0, y) * 0.8, z))
warp_mesh(lid, lambda x, y, z: (x, 0.82 + (y * math.cos(1.25) + (z + 0.5) * math.sin(1.25)), 0.5 - (-(z + 0.5) * math.cos(1.25) + y * math.sin(1.25)) * -1))
bits.append(lid)
for x in (-0.55, 0.55):
    bits += [box((0.14, 0.8, 0.03), (x, 0.42, -0.54), BAND, 0.01), box((0.14, 0.8, 0.03), (x, 0.42, 0.54), BAND, 0.01)]
bits.append(box((0.26, 0.28, 0.06), (0, 0.66, -0.55), BAND, 0.02))
heap = sphere(1, (0, 0.55, 0), GOLD, (0.74, 0.34, 0.42), segs=20, rings=10)
bits.append(heap)
for _ in range(70):
    a, r = random.uniform(0, math.tau), random.random() ** 0.5
    x, z = 0.72 * r * math.cos(a), 0.4 * r * math.sin(a)
    bits.append(box((0.13, 0.03, 0.13), (x, 0.56 + 0.34 * math.sqrt(max(0, 1 - r * r)), z), GOLD, 0, rot=(random.uniform(-0.8, 0.8), random.uniform(0, 3), random.uniform(-0.8, 0.8))))
for _ in range(26):
    a, r = random.uniform(0, math.tau), random.uniform(1.0, 2.0)
    bits.append(cylinder(0.075, 0.025, (r * math.cos(a), 0.03, r * 0.8 * math.sin(a) - 0.2), GOLD, "Y", 10))
chest = node("chest", bits)

# --- the octopus ---------------------------------------------------------------------------------
SKIN = mat("octopus-skin", 0xB5442E, 0.55)
PALE = mat("octopus-pale", 0xE6B39A, 0.6)
EYE = mat("octopus-eye", 0x111111, 0.2)
mantle = sphere(1, (0, 0, 0), SKIN, (1, 1, 1), segs=28, rings=18)
warp_mesh(mantle, lambda x, y, z: (x * (0.86 + 0.14 * y), y * 1.5 + 2.3 + 0.12 * math.sin(3 * x), z * (0.95 + 0.2 * y) + 0.55 * max(0, y) ** 2 + 0.05 * math.sin(5 * y)))
bulk = [mantle, sphere(0.86, (0, 0.95, -0.1), SKIN, (1.0, 0.85, 1.0), segs=20, rings=12)]
for s in (-1, 1):
    bulk += [sphere(0.27, (s * 0.62, 1.42, -0.52), SKIN, (1, 1.05, 1), segs=14, rings=9), sphere(0.17, (s * 0.72, 1.5, -0.68), PALE, segs=12, rings=8), box((0.2, 0.06, 0.05), (s * 0.77, 1.5, -0.83), EYE, 0.02, rot=(0, -s * 0.5, 0))]
for k in range(8):
    a = k / 8 * math.tau + 0.39
    verts, faces = [], []
    n, m = 30, 10
    curl = random.choice((-1, 1)) * random.uniform(0.7, 1.5)
    long_ = random.uniform(4.6, 6.0)
    x, z, way, y = 0.5 * math.cos(a), 0.5 * math.sin(a), a, 0.75
    centre = []
    for i in range(n + 1):
        t = i / n
        r = 0.36 * (1 - t) ** 0.85 + 0.03
        lift = 0.75 * (1 - t) ** 3 + 0.35 * math.sin(t * 7 + k) ** 2 * t * (1.3 - t) + 1.2 * max(0, t - 0.8)
        centre.append((x, r * 0.8 + lift, z, way, r))
        way += curl * (0.3 + 3.2 * t * t) / n * 2.0 + 0.5 * math.sin(t * 9 + k * 2) / n * 2
        x += math.cos(way) * long_ / n
        z += math.sin(way) * long_ / n
    for cx, cy, cz, w, r in centre:
        for j in range(m):
            b = j / m * math.tau
            verts.append((cx - math.sin(w) * r * math.cos(b), cy + r * 0.85 * math.sin(b), cz + math.cos(w) * r * math.cos(b)))
    for i in range(n):
        for j in range(m):
            faces.append((i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j))
    faces.append(tuple(range(n * m, n * m + m)))
    bulk.append(mesh("arm", verts, faces, [SKIN, PALE], [1 if 5 <= i % m <= 8 and i < n * m else 0 for i in range(len(faces))], 80))
octopus = node("octopus", bulk)

nodes = [sub, prop, sub_glass, wreck, chest, octopus]
if "--shots" in sys.argv:
    cam = studio()
    for o in nodes:
        o.hide_render = True
    for name, them, eye, at, up in (("sub", [sub, prop, sub_glass], (-5.4, 2.6, -6.6), (0, 0.1, 0.1), 1.4), ("sub-back", [sub, prop, sub_glass], (4.6, 2.2, 7.4), (0, 0.1, 0.2), 1.4), ("beaver", [wreck], (27, 13, 24), (0, 1.5, 0), 0.1), ("chest", [chest], (1.8, 2.3, -3.4), (0, 0.5, 0), 0), ("octopus", [octopus], (-5, 4.6, -9), (0, 1.2, 0), 0)):
        for o in them:
            o.hide_render = False
            o.location.z += up
        shoot(cam, os.path.join(OUT, name + ".png"), (eye[0], eye[1] + up, eye[2]), (at[0], at[1] + up, at[2]), 42)
        for o in them:
            o.hide_render = True
            o.location.z -= up
    for o in list(bpy.data.objects):
        if o not in nodes:
            bpy.data.objects.remove(o)
    for o in nodes:
        o.hide_render = False
sub_glass.hide_render = True
for o, far in ((sub, 0.5), (prop, 0.3), (wreck, 1.2), (chest, 0.4), (octopus, 0.9)):
    for other in nodes:
        other.hide_render = other is not o
    bake_ao([o], samples=64, floor=0.4, distance=far, ground=o not in (sub, prop))
export(os.path.join(OUT, "submarine.glb"), nodes)

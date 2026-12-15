"""The real ships on the Earth (src/drive-app/ships.js), modelled in Blender: one model of each kind
ships-rules.js's shipKind sorts AIS's ships into, at that kind's usual size, as ships.js draws them:
the bow along +z, port +x, up +y, the waterline at y 0. Each is a lofted hull (a raked stem, a flared
bow, a transom, its bottom under the water) and what's on it: a cruise ferry's decks of windows,
lifeboats and funnel; a container ship's stacks and bridge; a tanker's pipes and catwalk; a tug's
fenders and towing gear; an icebreaker's bluff bow and helideck; a trawler's gantry; a yacht's sails...

Its materials' names say what paints them: 'hull', 'band' (the hull's top band) and 'top' (the
superstructure) take the kind's paint in ships.js (so the tug's model serves the pilot and rescue
boats too); the rest keep their own colours. Each node's extras give its length and beam and its
lights' places (mast, port, stern, windows) for ships.js's night lights. ship-art.js stretches a
model to each ship's own length and beam.

    python scripts/blender/ships.py OUT_DIR
    node scripts/pack-ride-art.mjs OUT_DIR/ships.glb

Nodes: passenger, ferry, cargo, tanker, tug, pilot, icebreaker, fishing, sailing, pleasure, fast, navy,
work.
"""
import json
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import apply_mods, bake_ao, box, cylinder, export, g, join, lathe, link, mat, reset, shoot, smooth, sphere, studio, tube
import bmesh
import bpy

OUT = sys.argv[-1]
reset()
random.seed(5)

HULL = mat("hull", 0x283a57, 0.55, 0.15)
BAND = mat("band", 0xf4f4f2, 0.55, 0.1)
TOP = mat("top", 0xf6f6f3, 0.6, 0.05)
BOTTOM = mat("bottom", 0x8a2a22, 0.7, 0.0)
DECK = mat("deck", 0x5f6b62, 0.85, 0.0)
TEAK = mat("teak", 0xa88a62, 0.8, 0.0)
WINDOW = mat("windows", 0x1d2838, 0.15, 0.3)
DARK = mat("dark", 0x2a2c30, 0.6, 0.2)
GREY = mat("grey", 0x9aa0a6, 0.5, 0.4)
STEEL = mat("steel", 0xc7cbd0, 0.4, 0.6)
ORANGE = mat("orange", 0xf06a1a, 0.6, 0.0)
RED = mat("red", 0xb3261e, 0.6, 0.0)
YELLOW = mat("yellow", 0xe0b23a, 0.6, 0.0)
GREEN = mat("green", 0x3f6b4a, 0.8, 0.0)
RUBBER = mat("rubber", 0x1b1b1b, 0.9, 0.0)
SAIL = mat("sail", 0xf4f1ea, 0.85, 0.0)
CONTAINERS = [mat(f"box{i}", c, 0.7, 0.1) for i, c in enumerate([0xb03a2e, 0x2e6fb0, 0x2f8f4e, 0xd9a43d, 0x6c3483, 0xd35400, 0x7f8c8d, 0x1a5276])]

SECTION = [(1.0, 1.0), (1.0, 0.45), (1.0, 0.0), (0.99, -0.3), (0.94, -0.62), (0.8, -0.86), (0.55, -0.97), (0.25, -1.0), (0.0, -1.0)]


def hull(L, B, free, draft, bow=0.35, stern=0.86, sheer=0.3, rake=0.12, band=0.6, stations=28, fine=1.8, chine=False, deck=DECK, transom=0.1):
    """A lofted hull L long and B wide, its deck `free` above the water at the middle (rising to the bow
    by `sheer`), `draft` deep; its bow's last `bow` of its length tapering (fine: how full), the stem
    raked forward by `rake` of the bow's height, its stern a transom `stern` of the beam wide."""
    section = [(1.0, 1.0), (1.0, 0.45), (1.0, 0.0), (0.97, -0.4), (0.7, -0.8), (0.0, -1.0)] if chine else SECTION
    bm = bmesh.new()
    rings = []
    for i in range(stations + 1):
        u = i / stations
        if u > 1 - bow:
            w = 1 - ((u - (1 - bow)) / bow) ** fine
        elif u < transom:
            w = stern + (1 - stern) * math.sin(u / transom * math.pi / 2)
        else:
            w = 1.0
        w = max(w, 0.0)
        top = free * (1 + sheer * max(0.0, (u - 0.55) / 0.45) ** 2)
        deep = draft * (1 - max(0.0, (u - (1 - bow * 0.55)) / (bow * 0.55)) ** 2 * 0.85) if u > 1 - bow * 0.55 else draft
        if u < 0.06:
            deep *= 0.7 + 0.3 * u / 0.06
        z = -L / 2 + u * L
        ring = []
        for side in (1, -1):
            pts = section if side == 1 else list(reversed(section))[:-1]
            if side == -1:
                pts = list(reversed(section))
                pts = pts[1:]
            for sx, sy in pts:
                y = sy * (top if sy > 0 else deep)
                # The bow flares: higher up, it's wider, and its stem leans forward.
                ww = w
                if u > 1 - bow and sy > -0.2:
                    ww = min(1.0, w + (1 - w) * 0.25 * (sy + 0.2))
                zz = z
                if i == stations:
                    ww = 0.0
                    zz = z - rake * (top - y)
                ring.append(bm.verts.new(g(side * sx * ww * B / 2, y, zz)))
        rings.append(ring)
    me = bpy.data.meshes.new("hull")
    for m in (HULL, BAND, BOTTOM, deck):
        me.materials.append(m)
    n = len(rings[0])
    for i in range(stations):
        a, b = rings[i], rings[i + 1]
        for j in range(n - 1):
            f = bm.faces.new((a[j], b[j], b[j + 1], a[j + 1]))
            y = sum(v.co.z for v in f.verts) / 4
            topy = sum(max(v.co.z, 0) for v in f.verts) / 4
            f.material_index = 2 if y < -0.05 * draft else (1 if y > band * free else 0)
        f = bm.faces.new((a[n - 1], b[n - 1], b[0], a[0]))
        f.material_index = 3
    f = bm.faces.new(list(reversed(rings[0])))
    f.material_index = 0
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=0.0005)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(me)
    o = link(bpy.data.objects.new("hull", me))
    smooth(o, 35)
    return o


def deck_at(L, free, sheer, z):
    u = (z + L / 2) / L
    return free * (1 + sheer * max(0.0, (u - 0.55) / 0.45) ** 2)


def house(w, h, l, z, y, material=TOP, windows=0.35, rows=1, bevel=0.15, rake=0.0, frame=None):
    """A deckhouse w × h × l, its middle at z, from height y; `rows` dark bands of windows down its
    sides and across its front (windows: their height, as a part of a deck's)."""
    parts = [box((w, h, l), (0, y + h / 2, z), material, bevel=min(bevel, w * 0.1, h * 0.2), segs=2)]
    if rake:
        # A raked front: lean the front face back.
        o = parts[0]
        for v in o.data.vertices:
            gz = -v.co.y
            gy = v.co.z
            if gz > z + l / 2 - 0.01 * l - bevel:
                v.co.y = -(gz - rake * (gy - y) / h)
        o.data.update()
    if windows:
        dh = h / rows
        for r in range(rows):
            wy = y + dh * r + dh * 0.55
            for s in (1, -1):
                parts.append(box((0.06, dh * windows, l * 0.9), (s * w / 2, wy, z), WINDOW))
            parts.append(box((w * 0.86, dh * windows, 0.06), (0, wy, z + l / 2 - (rake * (wy - y) / h if rake else 0)), WINDOW))
    return parts


def funnel(w, h, l, z, y, colour=TOP, cap=DARK, lean=0.15):
    """An oval funnel w wide and l long, h tall from height y at z, leaning back, its top dark."""
    out = []
    for material, y0, hh, k in ((colour, 0, h, 1.0), (cap, h * 0.86, h * 0.15, 0.92)):
        f = cylinder(1, hh, (0, y0 + hh / 2, 0), material, axis="Y", verts=20)
        for v in f.data.vertices:
            t = v.co.z / h
            v.co.x *= w / 2 * (1 - 0.1 * t) * k
            v.co.y *= l / 2 * (1 - 0.1 * t) * k
            v.co.y += lean * v.co.z  # (Blender's +y is the game's -z: it leans back.)
            v.co.y -= z
            v.co.z += y
        f.data.update()
        out.append(f)
    return out


def mast(x, z, y0, y1, r=0.12, yard=0.0):
    parts = [tube((x, y0, z), (x, y1, z), r, STEEL)]
    if yard:
        parts.append(tube((x - yard / 2, y1 - yard * 0.3, z), (x + yard / 2, y1 - yard * 0.3, z), r * 0.6, STEEL))
    return parts


def rail(L0, L1, x, y, posts=10, r=0.04):
    parts = [tube((x, y + 1.0, L0), (x, y + 1.0, L1), r, STEEL)]
    for k in range(posts + 1):
        z = L0 + (L1 - L0) * k / posts
        parts.append(tube((x, y, z), (x, y + 1.0, z), r * 0.8, STEEL))
    return parts


def lifeboat(x, z, y, l=7.0):
    b = sphere(1, (x, y, z), ORANGE, scale=(1.2, 0.9, l / 2), segs=12, rings=8)
    c = box((2.0, 0.5, l * 0.6), (x, y + 0.6, z), BAND if False else TOP, bevel=0.2)
    return [b, c, tube((x * 0.93, y + 1.4, z - l * 0.3), (x * 0.93, y + 2.2, z - l * 0.3), 0.12, STEEL), tube((x * 0.93, y + 1.4, z + l * 0.3), (x * 0.93, y + 2.2, z + l * 0.3), 0.12, STEEL)]


def fenders(L, B, y, z0, z1, n, r):
    return [cylinder(r, B * 0.06, (s * B / 2, y, z0 + (z1 - z0) * k / max(1, n - 1)), RUBBER, axis="Z", verts=12) for s in (1, -1) for k in range(n)]


def finish(name, parts, L, B, lights):
    parts = [p for p in parts if p is not None]
    for p in parts:
        if p.name != "hull":
            smooth(p, 40)
    o = join(parts, name)
    o["kind"] = name
    o["length"] = L
    o["beam"] = B
    o["lights"] = json.dumps({k: [round(c, 2) for c in v] if k != "windows" else [[round(c, 2) for c in w] for w in v] for k, v in lights.items()})
    return o


# --- the ships --------------------------------------------------------------------------------------

def passenger():
    L, B, free, sheer = 170.0, 29.0, 9.0, 0.2
    p = [hull(L, B, free, 6.5, bow=0.3, sheer=sheer, rake=0.35, band=0.35, fine=1.6)]
    decks, h = 7, 2.9
    windows = []
    for d in range(decks):
        l = L * (0.74 - d * 0.04)
        z = -L * 0.02 - d * L * 0.012
        w = B * (0.98 if d < 2 else 0.92 - d * 0.015)
        y = free + d * h
        p += house(w, h, l, z, y, windows=0.4, bevel=0.5, rake=1.2 if d > 0 else 0.4)
        if d < 4:
            windows += [[s * w / 2, y + h * 0.55, z + k * l * 0.19] for s in (1, -1) for k in range(-2, 3)]
    # Its bridge with wings across its front, lifeboats in their davits down each side, the funnel.
    top = free + decks * h
    p += house(B * 1.06, 2.6, 6, L * 0.2, top - h, windows=0.5, bevel=0.3)
    for s in (1, -1):
        for k in range(5):
            p += lifeboat(s * (B / 2 - 0.6), -L * 0.2 + k * 10, free + 2 * h + 1.4)
    p += funnel(B * 0.3, 9, 14, -L * 0.25, top)
    p.append(box((B * 0.31, 2.2, 14.2), (0, top + 5.5, -L * 0.25 - 0.8), RED, bevel=0.4))
    p += mast(0, L * 0.12, top, top + 8, 0.25, yard=5)
    p.append(cylinder(1.6, 1.2, (0, top + 0.6, L * 0.02), GREY, axis="Y", verts=16))
    return finish("passenger", p, L, B, {"mast": [0, top + 8, L * 0.12], "port": [B * 0.53, top - 1.5, L * 0.2], "stern": [0, free + 1, -L * 0.5], "windows": windows[:11]})


def ferry():
    L, B, free, sheer = 35.0, 9.0, 1.6, 0.15
    p = [hull(L, B, free, 1.6, bow=0.22, sheer=sheer, rake=0.05, band=0.55, stern=0.95, fine=1.4)]
    # The open car deck with its ramps at both ends; the cabin and wheelhouse over one side.
    for s in (1, -1):
        p.append(box((0.3, 1.0, L * 0.8), (s * (B / 2 - 0.15), free + 0.5, 0), BAND))
    for e in (1, -1):
        p.append(box((B * 0.6, 0.25, 3.0), (0, free + 0.4, e * (L / 2 - 1.2)), GREY, rot=(e * -0.25, 0, 0)))
    for part in house(B * 0.32, 2.6, L * 0.45, 0, free + 1.0, windows=0.45, bevel=0.2) + house(B * 0.28, 2.2, 4.0, 0, free + 3.6, windows=0.55, bevel=0.2):
        for v in part.data.vertices:
            v.co.x += B * 0.3
        part.data.update()
        p.append(part)
    p += mast(B * 0.3, 0, free + 5.8, free + 8.5, 0.08)
    windows = [[s * B * 0.46, free + 2.4, k * L * 0.15] for s in (1,) for k in (-1, 0, 1)] + [[-B * 0.1, free + 2.4, 0]]
    return finish("ferry", p, L, B, {"mast": [B * 0.3, free + 8.5, 0], "port": [B * 0.47, free + 4.5, 0], "stern": [0, free + 1, -L * 0.5], "windows": windows})


def cargo():
    L, B, free, sheer = 140.0, 22.0, 7.0, 0.25
    p = [hull(L, B, free, 7.0, bow=0.3, sheer=0.45, rake=0.3, band=0.75, fine=1.7)]
    # Containers in stacks from behind the forecastle to the bridge; lashing bridges between bays.
    bays, across = 9, 8
    n = 97
    z0, z1 = -L * 0.28, L * 0.33
    for r in range(bays):
        z = z0 + (r + 0.5) * (z1 - z0) / bays
        for c in range(across):
            n = (n * 31 + 7) % 1009
            tall = 2 + n % 3
            x = (c - (across - 1) / 2) * 2.5
            for t in range(tall):
                k = (n + t * 3) % len(CONTAINERS)
                p.append(box((2.42, 2.55, (z1 - z0) / bays * 0.92), (x, free + 0.3 + 2.6 * t + 1.3, z), CONTAINERS[k], bevel=0.05, segs=1))
        p.append(box((B * 0.92, 0.6, 0.6), (0, free + 0.3, z), GREY))
    # The forecastle, the bridge block aft with its wings, the funnel behind it.
    p += house(B * 0.9, 12, L * 0.09, -L * 0.37, free, rows=4, windows=0.3, bevel=0.3)
    p += house(B * 1.04, 2.6, 5, -L * 0.33, free + 12, windows=0.5, bevel=0.2)
    p += funnel(B * 0.25, 7, 8, -L * 0.43, free + 12, colour=TOP)
    p += mast(0, -L * 0.34, free + 14.6, free + 19, 0.2, yard=4)
    p += mast(0, L * 0.44, deck_at(L, free, sheer, L * 0.44) + 2.2, deck_at(L, free, sheer, L * 0.44) + 9, 0.18)
    windows = [[s * B * 0.45, free + 11, -L * 0.38] for s in (1, -1)]
    return finish("cargo", p, L, B, {"mast": [0, free + 19, -L * 0.34], "port": [B * 0.52, free + 13, -L * 0.33], "stern": [0, free + 1, -L * 0.5], "windows": windows})


def tanker():
    L, B, free, sheer = 150.0, 25.0, 6.0, 0.2
    p = [hull(L, B, free, 9.0, bow=0.25, sheer=0.45, rake=0.25, band=0.8, fine=1.4)]
    # The deck's pipes and the catwalk down the middle, the manifold and its crane, the hatches.
    for x in (-3, -1.5, 0, 1.5, 3):
        p.append(tube((x, free + 0.8, -L * 0.3), (x, free + 0.8, L * 0.36), 0.35, GREY))
    p.append(box((1.6, 0.15, L * 0.66), (0, free + 2.4, L * 0.03), GREY))
    for k in range(12):
        z = -L * 0.3 + k * L * 0.06
        p.append(tube((0, free, z), (0, free + 2.3, z), 0.15, GREY))
        p.append(box((2.2, 0.6, 1.6), (B * 0.25 * (1 if k % 2 else -1), free + 0.3, z), GREY, bevel=0.1))
    p.append(box((B * 0.7, 1.8, 2.5), (0, free + 0.9, 0), GREY, bevel=0.1))
    p += mast(B * 0.3, 0, free, free + 9, 0.3)
    p.append(tube((B * 0.3, free + 8.5, 0), (-B * 0.05, free + 5, 6), 0.2, YELLOW))
    p += house(B * 0.9, 11, L * 0.09, -L * 0.37, free, rows=4, windows=0.3, bevel=0.3)
    p += house(B * 1.04, 2.6, 5, -L * 0.33, free + 11, windows=0.5, bevel=0.2)
    p += funnel(B * 0.22, 7, 8, -L * 0.43, free + 11, colour=TOP)
    p += mast(0, -L * 0.34, free + 13.6, free + 18, 0.2, yard=4)
    windows = [[s * B * 0.45, free + 10, -L * 0.38] for s in (1, -1)]
    return finish("tanker", p, L, B, {"mast": [0, free + 18, -L * 0.34], "port": [B * 0.52, free + 12, -L * 0.33], "stern": [0, free + 1, -L * 0.5], "windows": windows})


def tug():
    L, B, free, sheer = 28.0, 10.0, 1.8, 0.5
    p = [hull(L, B, free, 3.2, bow=0.4, sheer=sheer, rake=0.1, band=0.45, stern=0.8, fine=2.2, transom=0.25)]
    # A fender all round, rubber at the bow; the deckhouse and the tall wheelhouse forward; the winch.
    for s in (1, -1):
        p.append(tube((s * B / 2 * 1.02, free * 0.75, -L * 0.48), (s * B / 2 * 1.02, free * 0.75, L * 0.25), 0.35, RUBBER))
    p.append(box((B * 0.45, 1.6, 1.4), (0, free * 1.1, L * 0.49), RUBBER, bevel=0.5))
    p += house(B * 0.7, 2.4, L * 0.38, L * 0.08, free, windows=0.35, bevel=0.25)
    p += house(B * 0.55, 2.4, L * 0.18, L * 0.12, free + 2.4, windows=0.55, bevel=0.2, rake=0.4)
    p.append(cylinder(0.9, 2.6, (0, free + 0.9, -L * 0.18), GREY, axis="X", verts=16))
    p.append(box((1.0, 2.2, 1.0), (0, free + 1.1, -L * 0.36), YELLOW, bevel=0.1))
    p += funnel(1.4, 2.5, 2.0, L * 0.0, free + 2.4, colour=BAND)
    p += mast(0, L * 0.12, free + 4.8, free + 8.5, 0.1, yard=2)
    return finish("tug", p, L, B, {"mast": [0, free + 8.5, L * 0.12], "port": [B * 0.42, free + 4, L * 0.12], "stern": [0, free + 1, -L * 0.5], "windows": [[s * B * 0.3, free + 3.6, L * 0.12] for s in (1, -1)]})


def pilot():
    L, B, free, sheer = 16.0, 5.0, 1.3, 0.35
    p = [hull(L, B, free, 1.0, bow=0.45, sheer=sheer, rake=0.3, band=0.5, stern=0.9, fine=1.5, chine=True)]
    for s in (1, -1):
        p.append(tube((s * B / 2 * 1.02, free * 0.8, -L * 0.48), (s * B / 2 * 0.95, free * 0.9, L * 0.3), 0.18, RUBBER))
    p += house(B * 0.72, 2.0, L * 0.32, L * 0.05, free, windows=0.45, bevel=0.2, rake=0.5)
    p += mast(0, L * 0.0, free + 2.0, free + 4.2, 0.06, yard=1.2)
    p.append(box((1.4, 0.3, 1.0), (0, free + 2.15, -L * 0.05), GREY, bevel=0.05))
    for s in (1, -1):
        p += rail(-L * 0.45, -L * 0.15, s * B * 0.45, free, posts=4, r=0.03)
    return finish("pilot", p, L, B, {"mast": [0, free + 4.2, 0], "port": [B * 0.36, free + 1.6, L * 0.05], "stern": [0, free + 0.6, -L * 0.5], "windows": [[s * B * 0.36, free + 1.2, L * 0.05] for s in (1, -1)]})


def icebreaker():
    L, B, free, sheer = 100.0, 24.0, 4.5, 0.4
    p = [hull(L, B, free, 8.0, bow=0.32, sheer=sheer, rake=0.9, band=0.55, fine=1.1)]
    # A tall superstructure forward with the bridge on top, its wings; a helideck aft; cranes.
    p += house(B * 0.8, 3, L * 0.36, L * 0.07, free, windows=0.35, bevel=0.4)
    p += house(B * 0.7, 3, L * 0.3, L * 0.09, free + 3, windows=0.35, bevel=0.4)
    p += house(B * 0.62, 3, L * 0.18, L * 0.14, free + 6, windows=0.35, bevel=0.4)
    p += house(B * 0.98, 2.8, 5, L * 0.2, free + 9, windows=0.6, bevel=0.3, rake=0.8)
    p += funnel(B * 0.28, 6, 6, -L * 0.05, free + 9, colour=YELLOW)
    p += mast(0, L * 0.16, free + 11.8, free + 17, 0.2, yard=4)
    p.append(cylinder(B * 0.32, 0.4, (0, free + 3.2, -L * 0.33), GREY, axis="Y", verts=24))
    for k in range(4):
        p.append(tube((0, free, -L * 0.33 + (k - 1.5) * 4), (0, free + 3.0, -L * 0.33 + (k - 1.5) * 4), 0.25, GREY))
    p.append(box((B * 0.2, 0.05, 0.6), (0, free + 3.42, -L * 0.33), BAND))
    p.append(tube((B * 0.32, free, -L * 0.1), (B * 0.4, free + 9, -L * 0.18), 0.4, YELLOW))
    windows = [[s * B * 0.4, free + 4.5, L * z] for s in (1, -1) for z in (0, 0.1, 0.2)]
    return finish("icebreaker", p, L, B, {"mast": [0, free + 17, L * 0.16], "port": [B * 0.5, free + 10, L * 0.2], "stern": [0, free + 1, -L * 0.5], "windows": windows})


def fishing():
    L, B, free, sheer = 20.0, 6.0, 1.5, 0.55
    p = [hull(L, B, free, 2.2, bow=0.38, sheer=sheer, rake=0.15, band=0.6, stern=0.85, fine=1.8)]
    # The wheelhouse forward, the gantry over the stern ramp, the net drum, the whaleback.
    p.append(box((B * 0.55, 1.0, L * 0.12), (0, deck_at(L, free, sheer, L * 0.34) + 0.4, L * 0.34), BAND, bevel=0.2))
    p += house(B * 0.62, 2.2, L * 0.2, L * 0.17, free, windows=0.45, bevel=0.15, rake=0.3)
    p += house(B * 0.5, 1.6, L * 0.12, L * 0.17, free + 2.2, windows=0.6, bevel=0.12, rake=0.3)
    for s in (1, -1):
        p.append(tube((s * B * 0.42, free, -L * 0.42), (s * B * 0.38, free + 4.2, -L * 0.42), 0.15, ORANGE))
    p.append(tube((B * 0.4, free + 4.2, -L * 0.42), (-B * 0.4, free + 4.2, -L * 0.42), 0.15, ORANGE))
    p.append(cylinder(0.7, B * 0.5, (0, free + 0.9, -L * 0.22), GREEN, axis="X", verts=16))
    p += mast(0, L * 0.12, free + 3.8, free + 6.5, 0.08, yard=1.6)
    p.append(tube((0, free + 6.4, L * 0.12), (0, free + 1, -L * 0.4), 0.03, STEEL))
    return finish("fishing", p, L, B, {"mast": [0, free + 6.5, L * 0.12], "port": [B * 0.32, free + 2.4, L * 0.17], "stern": [0, free + 0.8, -L * 0.5], "windows": [[s * B * 0.31, free + 1.2, L * 0.17] for s in (1, -1)]})


def sailing():
    L, B, free, sheer = 12.0, 4.0, 1.1, 0.2
    p = [hull(L, B, free, 0.6, bow=0.55, sheer=sheer, rake=0.3, band=0.7, stern=0.75, fine=1.6, deck=TEAK)]
    # The keel and rudder under it, the coachroof, the mast with its boom, the main and the jib.
    p.append(box((0.25, 1.4, 1.6), (0, -1.2, L * 0.02), HULL, bevel=0.08))
    p.append(sphere(0.35, (0, -1.9, L * 0.0), DARK, scale=(0.8, 0.6, 2.4), segs=12, rings=8))
    p.append(box((0.15, 1.0, 0.6), (0, -0.6, -L * 0.42), HULL, bevel=0.05))
    p += house(B * 0.6, 0.55, L * 0.32, L * 0.06, free, windows=0.4, bevel=0.15, rake=0.2)
    tall = L * 1.3
    mz = L * 0.1
    p.append(tube((0, free, mz), (0, free + tall, mz), 0.09, STEEL))
    p.append(tube((0, free + 1.3, mz), (0, free + 1.3, -L * 0.36), 0.07, STEEL))
    def sheet(points, material):
        bm = bmesh.new()
        vs = [bm.verts.new(g(*pt)) for pt in points]
        bm.faces.new(vs)
        bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=6, use_grid_fill=True)
        for v in bm.verts:
            gy = v.co.z
            v.co.x += 0.35 * math.sin(max(0.0, min(1.0, (gy - free) / tall)) * math.pi)
        me = bpy.data.meshes.new("sail")
        bm.to_mesh(me)
        o = link(bpy.data.objects.new("sail", me))
        me.materials.append(material)
        sol = o.modifiers.new("s", "SOLIDIFY")
        sol.thickness = 0.03
        return apply_mods(o)
    p.append(sheet([(0, free + 1.4, mz - 0.1), (0, free + 1.4, -L * 0.36), (0, free + tall * 0.93, mz - 0.15), (0, free + tall * 0.95, mz - 0.12)], SAIL))
    p.append(sheet([(0, free + 0.8, mz + 0.3), (0, free + tall * 0.82, mz + 0.1), (0, free + 0.9, L * 0.47), (0, free + 0.85, L * 0.4)], SAIL))
    p.append(tube((0, free + tall * 0.85, mz), (0, free + 0.4, L * 0.49), 0.02, STEEL))
    p.append(tube((0, free + tall, mz), (0, free + 0.4, -L * 0.48), 0.02, STEEL))
    for s in (1, -1):
        p += rail(-L * 0.45, L * 0.4, s * B * 0.46, free, posts=6, r=0.025)
    return finish("sailing", p, L, B, {"mast": [0, free + tall, mz], "port": [B * 0.48, free + 0.3, L * 0.4], "stern": [0, free + 0.5, -L * 0.5], "windows": []})


def pleasure():
    L, B, free, sheer = 10.0, 3.5, 1.0, 0.35
    p = [hull(L, B, free, 0.5, bow=0.5, sheer=sheer, rake=0.5, band=0.55, stern=0.9, fine=1.6, chine=True, deck=TEAK)]
    # The cabin with its windscreen, the seats, a rail round the foredeck, the outboard.
    p += house(B * 0.75, 0.75, L * 0.3, L * 0.08, free, windows=0.5, bevel=0.15, rake=0.4)
    p.append(box((B * 0.7, 0.5, 0.06), (0, free + 1.0, L * 0.2), WINDOW, rot=(-0.6, 0, 0)))
    p.append(box((B * 0.75, 0.45, L * 0.2), (0, free + 0.2, -L * 0.25), mat("seats", 0xe9e2d0, 0.8), bevel=0.12))
    for s in (1, -1):
        p += rail(L * 0.25, L * 0.45, s * B * 0.42, free, posts=3, r=0.02)
    p.append(box((0.45, 1.0, 0.4), (0, free * 0.6, -L * 0.53), DARK, bevel=0.1))
    p.append(tube((0, free + 0.75, L * 0.05), (0, free + 1.8, L * 0.05), 0.04, STEEL))
    return finish("pleasure", p, L, B, {"mast": [0, free + 1.8, L * 0.05], "port": [B * 0.45, free + 0.3, L * 0.3], "stern": [0, free + 0.5, -L * 0.5], "windows": []})


def fast():
    L, B, free, sheer = 30.0, 8.0, 2.0, 0.1
    p = []
    # A catamaran: two slim hulls and the bridging deck with the saloon on it.
    for s in (1, -1):
        h = hull(L, B * 0.26, free, 1.4, bow=0.4, sheer=sheer, rake=0.5, band=0.55, stern=0.9, fine=1.5)
        for v in h.data.vertices:
            v.co.x += s * B * 0.37
        h.data.update()
        p.append(h)
    p.append(box((B, 1.0, L * 0.85), (0, free + 0.3, -L * 0.03), BAND, bevel=0.3))
    p += house(B * 0.92, 2.6, L * 0.62, -L * 0.03, free + 0.8, windows=0.5, bevel=0.6, rake=1.5)
    p += house(B * 0.5, 1.6, L * 0.14, L * 0.12, free + 3.4, windows=0.6, bevel=0.3, rake=0.8)
    p += mast(0, L * 0.05, free + 5.0, free + 7.0, 0.07, yard=1.4)
    windows = [[s * B * 0.46, free + 2.2, L * z] for s in (1, -1) for z in (-0.2, 0.0, 0.2)]
    return finish("fast", p, L, B, {"mast": [0, free + 7, L * 0.05], "port": [B * 0.47, free + 2.4, L * 0.2], "stern": [0, free + 1, -L * 0.5], "windows": windows})


def navy():
    L, B, free, sheer = 60.0, 10.0, 3.0, 0.45
    p = [hull(L, B, free, 2.8, bow=0.45, sheer=sheer, rake=0.5, band=0.0, stern=0.92, fine=1.6, deck=GREY)]
    # A stealthy superstructure with sloped sides, the mast with its radar, the gun forward, the boats.
    s = house(B * 0.8, 3.0, L * 0.36, -L * 0.02, free, windows=0, bevel=0.3, material=TOP)
    for o in s:
        for v in o.data.vertices:
            gy = v.co.z
            v.co.x *= 1 - 0.18 * (gy - free) / 3.0
        o.data.update()
    p += s
    p += house(B * 0.6, 2.4, L * 0.14, L * 0.08, free + 3.0, windows=0.45, bevel=0.2, rake=0.8)
    p.append(cylinder(1.4, 1.6, (0, free + 5.4 + 0.8, L * 0.05), TOP, axis="Y", verts=6, r2=0.7))
    p += mast(0, L * 0.05, free + 7, free + 12, 0.15, yard=3)
    p.append(box((2.6, 0.2, 0.5), (0, free + 10, L * 0.05), DARK, bevel=0.05))
    gz = L * 0.3
    gy = deck_at(L, free, sheer, gz)
    p.append(cylinder(1.3, 1.2, (0, gy + 0.6, gz), TOP, axis="Y", verts=12, r2=0.9))
    p.append(tube((0, gy + 0.8, gz + 0.8), (0, gy + 1.0, gz + 5.0), 0.12, TOP))
    for side in (1, -1):
        p.append(sphere(1, (side * B * 0.38, free + 1.6, -L * 0.15), RUBBER, scale=(0.9, 0.6, 3.0), segs=12, rings=8))
    p.append(box((B * 0.2, 0.1, 6), (0, free + 0.05, -L * 0.42), BAND))
    return finish("navy", p, L, B, {"mast": [0, free + 12, L * 0.05], "port": [B * 0.38, free + 4.5, L * 0.1], "stern": [0, free + 1, -L * 0.5], "windows": [[s * B * 0.3, free + 4.2, L * 0.08] for s in (1, -1)]})


def work():
    L, B, free, sheer = 40.0, 10.0, 2.0, 0.4
    p = [hull(L, B, free, 3.0, bow=0.32, sheer=sheer, rake=0.2, band=0.55, stern=0.95, fine=1.5)]
    # An offshore workboat: the superstructure forward, the open aft deck, a crane and an A-frame.
    p += house(B * 0.82, 2.8, L * 0.24, L * 0.28, free, windows=0.35, bevel=0.25)
    p += house(B * 0.7, 2.6, L * 0.16, L * 0.3, free + 2.8, windows=0.55, bevel=0.2, rake=0.6)
    p += mast(0, L * 0.3, free + 5.4, free + 9, 0.12, yard=2.5)
    for s in (1, -1):
        p.append(box((0.4, 1.2, L * 0.55), (s * (B / 2 - 0.2), free + 0.6, -L * 0.18), BAND))
    p.append(cylinder(0.5, 1.2, (-B * 0.3, free + 0.6, L * 0.05), YELLOW, axis="Y", verts=12))
    p.append(tube((-B * 0.3, free + 1.2, L * 0.05), (B * 0.1, free + 7, -L * 0.15), 0.3, YELLOW))
    p.append(tube((B * 0.1, free + 7, -L * 0.15), (B * 0.1, free + 3, -L * 0.15), 0.03, STEEL))
    for s in (1, -1):
        p.append(tube((s * B * 0.4, free, -L * 0.47), (s * B * 0.35, free + 5.5, -L * 0.45), 0.25, YELLOW))
    p.append(tube((B * 0.35, free + 5.5, -L * 0.45), (-B * 0.35, free + 5.5, -L * 0.45), 0.25, YELLOW))
    p.append(box((2.4, 2.4, 3.0), (B * 0.15, free + 1.2, -L * 0.25), CONTAINERS[1], bevel=0.05))
    return finish("work", p, L, B, {"mast": [0, free + 9, L * 0.3], "port": [B * 0.42, free + 4.5, L * 0.3], "stern": [0, free + 1, -L * 0.5], "windows": [[s * B * 0.41, free + 1.5, L * 0.28] for s in (1, -1)]})


nodes = [build() for build in (passenger, ferry, cargo, tanker, tug, pilot, icebreaker, fishing, sailing, pleasure, fast, navy, work)]
if os.environ.get("AO", "1") != "0":
    # Each its own size: the AO's reach scaled to it, each baked alone (no floor: the sea's flat).
    for o in nodes:
        bake_ao([o], samples=32, floor=0.55, distance=max(0.6, o["length"] * 0.02), ground=False)
export(os.path.join(OUT, "ships.glb"), nodes, extras=True)

if os.environ.get("PREVIEW"):
    cam = studio()
    for o in nodes:
        o.hide_render = True
    for o in nodes:
        o.hide_render = False
        L = o["length"]
        shoot(cam, os.path.join(OUT, f"ship-{o.name}.png"), (L * 0.8, L * 0.35, L * 0.9), (0, L * 0.06, 0), lens=40)
        o.hide_render = True

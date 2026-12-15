"""Pieces shared by the Moon hardware's Blender art (scripts/blender/moon-hardware.py): foil-wrapped
boxes and prisms, solar panels with their cells, landing legs, wire-mesh and solid wheels, dishes.
Positions are in the game's frame (y up, the front toward -z), as lib.py's are.
"""
import math
import random

import bpy  # (first: bmesh comes with it)
import bmesh
from mathutils import Euler, Matrix, Vector

from lib import box, cylinder, g, lathe, link, mat, tube

random.seed(11)


def materials():
    return {
        "gold": mat("gold-foil", 0xd9a640, 0.32, 0.7),
        "amber": mat("amber-foil", 0xc47a24, 0.35, 0.65),
        "black": mat("black-foil", 0x2a2b30, 0.55, 0.3),
        "silver": mat("silver", 0xc9cdd4, 0.35, 0.75),
        "alu": mat("aluminium", 0xb4b8bf, 0.45, 0.6),
        "grey": mat("grey", 0x7c8088, 0.5, 0.4),
        "dark": mat("dark", 0x34363b, 0.55, 0.4),
        "white": mat("white", 0xe9e9e4, 0.6, 0.05),
        "cells": mat("cells", 0x1a2c5a, 0.18, 0.35),
        "mirror": mat("mirror", 0xdfe4ea, 0.12, 0.9),
        "glass": mat("glass", 0x1b2430, 0.1, 0.3),
    }


def xf(o, at=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
    """Turn (three.js's XYZ order, game frame), scale and move a part's mesh where it is built (about
    the game's origin)."""
    r = Euler(rot, "ZYX").to_matrix()
    for v in o.data.vertices:
        p = Vector((v.co.x, v.co.z, -v.co.y))
        p = Vector((p.x * scale[0], p.y * scale[1], p.z * scale[2]))
        p = r @ p + Vector(at)
        v.co = g(*p)
    o.data.update()
    return o


def crinkled(corners, material, cuts=10, depth=0.03, name="foil"):
    """A quad (four game points) cut into a grid and its inside pushed in and out along its normal at
    random, as foil wrapped round a frame is; its edges stay put so quads meet."""
    bm = bmesh.new()
    vs = [bm.verts.new(g(*p)) for p in corners]
    bm.faces.new(vs)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=cuts, use_grid_fill=True)
    bm.normal_update()
    bm.faces.ensure_lookup_table()
    normal = bm.faces[0].normal.copy()
    rim = set()
    for e in bm.edges:
        if e.is_boundary:
            rim.update(e.verts)
    for v in bm.verts:
        if v not in rim:
            v.co += normal * (random.uniform(-1, 1) * depth)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    o = link(bpy.data.objects.new(name, me))
    me.materials.append(material)
    return o


def foil_box(size, at, material, depth=0.025, sides=None, bottom=None):
    """A box ( x, y, z ) round `at` with crinkled foil faces (`sides`: a material per face, +x -x +y -y
    +z -z; `bottom` the underside's)."""
    sx, sy, sz = (s / 2 for s in size)
    cx, cy, cz = at
    P = lambda x, y, z: (cx + x * sx, cy + y * sy, cz + z * sz)
    faces = [
        [P(1, -1, -1), P(1, -1, 1), P(1, 1, 1), P(1, 1, -1)],
        [P(-1, -1, 1), P(-1, -1, -1), P(-1, 1, -1), P(-1, 1, 1)],
        [P(-1, 1, -1), P(1, 1, -1), P(1, 1, 1), P(-1, 1, 1)],
        [P(-1, -1, 1), P(1, -1, 1), P(1, -1, -1), P(-1, -1, -1)],
        [P(1, -1, 1), P(-1, -1, 1), P(-1, 1, 1), P(1, 1, 1)],
        [P(-1, -1, -1), P(1, -1, -1), P(1, 1, -1), P(-1, 1, -1)],
    ]
    out = []
    for i, f in enumerate(faces):
        m = (sides[i] if sides else material) if i != 3 else (bottom or material)
        span = max(math.dist(f[0], f[1]), math.dist(f[1], f[2]))
        out.append(crinkled(f, m, cuts=max(3, int(span / 0.12)), depth=depth * (0.4 if i in (2, 3) else 1)))
    return out


def foil_prism(n, r, y0, y1, materials_round, cap_top=None, cap_bottom=None, turn=0.0, at=(0, 0)):
    """An n-sided upright prism (corner radius r) between y0 and y1, its sides crinkled foil in turn
    from materials_round."""
    out = []
    corner = lambda k, y: (at[0] + r * math.cos(turn + 2 * math.pi * k / n), y, at[1] + r * math.sin(turn + 2 * math.pi * k / n))
    for k in range(n):
        a, b = corner(k, y0), corner(k + 1, y0)
        A, B = corner(k, y1), corner(k + 1, y1)
        span = max(math.dist(a, b), y1 - y0)
        out.append(crinkled([a, b, B, A], materials_round[k % len(materials_round)], cuts=max(3, int(span / 0.12))))
    bm = bmesh.new()
    for y, flip, m in ((y0, True, cap_bottom), (y1, False, cap_top)):
        if m is None:
            continue
        vs = [bm.verts.new(g(*corner(k, y))) for k in range(n)]
        bm.faces.new(vs[::-1] if flip else vs)
    if len(bm.faces):
        me = bpy.data.meshes.new("caps")
        bm.to_mesh(me)
        o = link(bpy.data.objects.new("caps", me))
        me.materials.append(cap_top or cap_bottom)
        out.append(o)
    return out


def solar(w, d, at, rot, M, cells=(8, 6), thick=0.03, frame=0.03):
    """A solar panel w × d, its cells (a grid, silver between them) facing +y before it's turned by
    rot and moved to at."""
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=cells[0], y_segments=cells[1], size=0.5)
    for v in bm.verts:
        v.co = Vector((v.co.x * (w - frame * 2), v.co.y * (d - frame * 2), thick / 2 + 0.002))
    res = bmesh.ops.inset_individual(bm, faces=bm.faces[:], thickness=min(w / cells[0], d / cells[1]) * 0.06, depth=0)
    me = bpy.data.meshes.new("cells")
    me.materials.append(M["cells"])
    me.materials.append(M["silver"])
    inner = set(bm.faces) - set(res["faces"]) if res.get("faces") else set()
    for f in bm.faces:
        f.material_index = 1 if f in res.get("faces", []) else 0
    bm.to_mesh(me)
    o = link(bpy.data.objects.new("cells", me))
    # (Built in Blender's xy, facing +z: that's the game's xz, facing +y.)
    back = box((w, thick, d), (0, 0, 0), M["silver"], bevel=0.006)
    for part in (o, back):
        xf(part, at, rot)
    return [o, back]


def strut_leg(top, foot, M, pad=0.3, upper="gold", braces=(), probe=0.0):
    """A landing leg: a foil-wrapped strut from the body down to the knee, the shock absorber's bright
    piston on down to a dished pad; braces: body points that struts run from to the knee."""
    knee = tuple(top[i] + (foot[i] - top[i]) * 0.55 for i in range(3))
    out = [tube(top, knee, 0.06 * pad / 0.3 + 0.02, M[upper]), tube(knee, foot, 0.04 * pad / 0.3 + 0.015, M["silver"])]
    out.append(tube(tuple(knee[i] + (foot[i] - knee[i]) * -0.03 for i in range(3)), tuple(knee[i] + (foot[i] - knee[i]) * 0.06 for i in range(3)), 0.07 * pad / 0.3 + 0.02, M["dark"]))
    p = lathe([(0.0, 0.0), (pad * 0.65, 0.015), (pad * 0.95, 0.05), (pad, pad * 0.35), (pad * 0.9, pad * 0.37), (0.0, pad * 0.37)], M["silver"], 28, "pad", axis="Y")
    xf(p, (foot[0], 0, foot[2]))
    out.append(p)
    out.append(tube((foot[0], pad * 0.37, foot[2]), (foot[0], foot[1] + 0.02, foot[2]), 0.045 * pad / 0.3, M["silver"]))
    for b in braces:
        out.append(tube(b, knee, 0.025 * pad / 0.3 + 0.008, M["silver"]))
    if probe:
        out.append(tube((foot[0], 0.05, foot[2]), (foot[0], 0.05 - 0.01, foot[2] + 0.001), 0.01, M["silver"]))
    return out


def corner_leg(sx, sz, body_half, top_y, reach, M, pad=0.3, upper="gold"):
    """A leg on a body's corner (sx, sz ±1): from the corner out and down to a pad `reach` out, braced
    back to the body's sides below."""
    top = (sx * body_half, top_y, sz * body_half)
    foot = (sx * reach, pad * 0.37, sz * reach)
    braces = [(sx * body_half, top_y - 0.55, sz * body_half * 0.2), (sx * body_half * 0.2, top_y - 0.55, sz * body_half)]
    return strut_leg(top, foot, M, pad, upper, braces)


def mesh_wheel(r, w, at, M, chevrons=16, mesh="dark", spokes=6):
    """A wire-mesh wheel (its axle along x): the mesh tyre, bright chevron treads round it, rims and a
    hub with its spokes."""
    x0, y0, z0 = at
    out = []
    band = lathe([(r * 0.93, -w / 2), (r, -w * 0.4), (r * 1.01, 0), (r, w * 0.4), (r * 0.93, w / 2)], M[mesh], 36, "tyre", axis="X")
    xf(band, at)
    out.append(band)
    for s in (-1, 1):
        rim = lathe([(r * 0.9, s * w / 2 - 0.012), (r * 0.94, s * w / 2), (r * 0.9, s * w / 2 + 0.012)], M["silver"], 36, "rim", axis="X")
        xf(rim, at)
        out.append(rim)
    for k in range(chevrons):
        a = 2 * math.pi * k / chevrons
        a2 = a + 0.18
        P = lambda aa, x, rr=r * 1.02: (x0 + x, y0 + rr * math.cos(aa), z0 + rr * math.sin(aa))
        out.append(tube(P(a, -w * 0.45), P(a2, 0), 0.008 + r * 0.01, M["silver"]))
        out.append(tube(P(a2, 0), P(a, w * 0.45), 0.008 + r * 0.01, M["silver"]))
    hub = cylinder(r * 0.22, w * 0.7, at, M["grey"], axis="X", verts=16)
    out.append(hub)
    for k in range(spokes):
        a = 2 * math.pi * k / spokes
        for s in (-1, 1):
            out.append(tube((x0 + s * w * 0.3, y0, z0), (x0 + s * w * 0.46, y0 + r * 0.9 * math.cos(a), z0 + r * 0.9 * math.sin(a)), 0.006 + r * 0.008, M["alu"]))
    return out


def solid_wheel(r, w, at, M, material="alu", grousers=12):
    """A solid metal wheel (its axle along x) with grousers across its tread and a hub cap."""
    out = []
    t = lathe([(r * 0.3, -w / 2), (r * 0.92, -w / 2), (r, -w * 0.42), (r, w * 0.42), (r * 0.92, w / 2), (r * 0.3, w / 2)], M[material], 32, "wheel", axis="X")
    xf(t, at)
    out.append(t)
    for k in range(grousers):
        a = 2 * math.pi * k / grousers
        out.append(box((w * 0.92, r * 0.08, r * 0.05), (at[0], at[1] + r * math.cos(a), at[2] + r * math.sin(a)), M[material], rot=(-a, 0, 0)))
    out.append(cylinder(r * 0.3, w * 1.05, at, M["dark"], axis="X", verts=16))
    return out


def dish(r, depth, at, rot, M, material="white", ribs=0, feed=True):
    """A dish antenna of radius r, its hollow facing +y before it's turned by rot and moved to at."""
    steps = 8
    prof = [(r * i / steps, depth * (i / steps) ** 2) for i in range(steps + 1)]
    prof += [(r * 1.0, depth + 0.012)] + [(r * i / steps, depth * (i / steps) ** 2 - 0.012) for i in range(steps, -1, -1)]
    d = lathe(prof, M[material], 32, "dish", axis="Y")
    out = [d]
    for k in range(ribs):
        a = 2 * math.pi * k / ribs
        out.append(tube((0, 0.01, 0), (r * math.cos(a), depth + 0.01, r * math.sin(a)), 0.006, M["silver"]))
    if feed:
        out.append(tube((0, 0, 0), (0, depth * 1.6 + r * 0.35, 0), 0.008 + r * 0.01, M["silver"]))
        out.append(cylinder(r * 0.08, r * 0.1, (0, depth * 1.6 + r * 0.35, 0), M["grey"], axis="Y", verts=12))
    for o in out:
        xf(o, at, rot)
    return out

"""Tower crane foundation before the pour, modelled in Blender for the library (npm run
blender-model -- tower-crane-base-prepour).

A 20 x 20 ft pad, 5 ft deep, on its blinding: plywood edge forms on studs and doubled walers,
raked back to stakes in the ground; the bottom mat (#8 bars at 8 in both ways, their ends turned
up) on cover blocks, the top mat (ends turned down) on bar chairs, and side bars round the edges;
four anchor legs on their base plates, gusseted, standing a foot and a half out of the pour, with the
red setting frame (I-beams, cross-braced, lifting lugs) bolted across their tops.

    ~/.venvs/bpy/bin/python scripts/blender/library/tower-crane-base-prepour.py OUT_DIR
"""
import math
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from lib import bar, cylinder, g, library_item, mat, member, node, rbox, reset  # noqa: E402

ITEM = dict(
    id="tower-crane-base-prepour",
    name="Tower crane foundation before the pour (20 × 20 ft, 5 ft deep: formwork, top and bottom rebar mats, "
    "4 cast-in anchor legs on their setting frame)",
    category="Cranes & lifts",
    keywords="tower crane foundation tower crane base crane base anchor frame fixing angles cast in anchors expendable legs "
    "setting frame template rebar mat footing pad foundation before pour crane footing",
    size=(8.13, 2.33, 8.17),
)

reset()
FT, IN = 0.3048, 0.0254
S = 10 * FT  # half the pad
DEEP = 5 * FT
Y0 = 0.075  # top of the blinding
TOP = Y0 + DEEP  # top of the pour

CONCRETE = mat("concrete", 0xaaa69e, 0.95)
PLY = mat("plywood", 0xb98f57, 0.8)
TIMBER = mat("timber", 0xcaa56d, 0.85)
STAKE = mat("stake", 0x9c7a4c, 0.9)
REBAR = mat("rebar", 0x6e4a31, 0.75, 0.35)
LEG = mat("galvanised", 0x8a8f94, 0.45, 0.6)
FRAME = mat("frame-red", 0xb3281d, 0.5, 0.25)
BOLT = mat("bolt", 0x3b3d40, 0.5, 0.7)
SPACER = mat("spacer", 0x8e8b85, 0.9)

parts = []
P = parts.append

# --- blinding: a slab under it all, cut into cells for the AO ---
P(rbox((2 * S + 0.4, Y0, 2 * S + 0.4), (0, 0, 0), CONCRETE, bevel=0.02, step=0.4, base=True, name="blinding"))

# --- edge forms: plywood, studs at 2 ft, doubled walers, braces to stakes ---
PLY_T = 0.018
STUD = (0.038, 0.089)
for s in (-1, 1):
    for axis in ("x", "z"):
        def at(t, n, y=0.0):
            """A point t along the side, n out from the pad's middle, at height y."""
            return (t, y, s * n) if axis == "z" else (s * n, y, t)

        def size(along, out, up):
            return (along, up, out) if axis == "z" else (out, up, along)

        # The panel, butted at the corners (the x sides run long over the z sides' ends).
        run = 2 * S + (2 * PLY_T if axis == "z" else 0)
        P(rbox(size(run, PLY_T, DEEP), at(0, S + PLY_T / 2, Y0), PLY, bevel=0.004, step=0.5, base=True, name="ply"))
        # Studs, upright.
        n = int((2 * S) / 0.6)
        for i in range(n + 1):
            t = -S + 0.1 + i * (2 * S - 0.2) / n
            P(rbox(size(STUD[0], STUD[1], DEEP - 0.02), at(t, S + PLY_T + STUD[1] / 2, Y0), TIMBER, bevel=0.005, segs=1, base=True, name="stud"))
        # Walers: two 2 x 6s on edge, doubled, low and high; they lap past the corners, the x sides'
        # a waler's depth above the z sides' so they cross there.
        wo = S + PLY_T + STUD[1]
        lift = 0.15 if axis == "x" else 0.0
        for y in (Y0 + 0.22 + lift, Y0 + DEEP - 0.5 + lift):
            for k in range(2):
                P(rbox(size(2 * S + 0.4, 0.038, 0.14), at(0, wo + 0.019 + k * 0.038, y), TIMBER,
                       bevel=0.005, base=True, name="waler"))
        # Raking braces from the top waler down to a stake about a metre out, with a cleat on the stake.
        for t in (-2.4, -0.8, 0.8, 2.4):
            top = at(t, wo + 0.076 + 0.02, Y0 + DEEP - 0.36 + lift)
            foot = at(t, S + 0.95, 0.06)
            P(member(top, foot, 0.038, 0.089, TIMBER, bevel=0.005, name="brace"))
            P(rbox((0.05, 0.32, 0.05), at(t + 0.06, S + 0.99, 0), STAKE, bevel=0.006, base=True, name="stake"))
            # A short kicker block on the ground at the brace's foot.
            P(rbox(size(0.3, 0.089, 0.038), at(t, S + 0.93, 0), TIMBER, bevel=0.005, base=True, name="cleat"))

# --- reinforcement ---
R = 0.0127  # #8 bars
COVER = 0.075
INNER = S - COVER
COUNT = round((2 * S - 2 * COVER) / (8 * IN))
ticks = [-INNER + i * 2 * INNER / COUNT for i in range(COUNT + 1)]
ya, yb = Y0 + COVER + R, Y0 + COVER + 3 * R  # bottom mat: x bars, then z bars on them
yc, yd = TOP - COVER - 3 * R, TOP - COVER - R  # top mat
UP = 0.42  # the ends turned up (bottom) and down (top)
for t in ticks:
    P(bar([(-INNER, ya + UP, t), (-INNER, ya, t), (INNER, ya, t), (INNER, ya + UP, t)], R, REBAR, name="bx", steps=2))
    P(bar([(t, yb + UP, -INNER + 2 * R), (t, yb, -INNER + 2 * R), (t, yb, INNER - 2 * R), (t, yb + UP, INNER - 2 * R)], R, REBAR, name="bz", steps=2))
    P(bar([(-INNER + 4 * R, yc - UP, t), (-INNER + 4 * R, yc, t), (INNER - 4 * R, yc, t), (INNER - 4 * R, yc - UP, t)], R, REBAR, name="tx", steps=2))
    P(bar([(t, yd - UP, -INNER + 6 * R), (t, yd, -INNER + 6 * R), (t, yd, INNER - 6 * R), (t, yd - UP, INNER - 6 * R)], R, REBAR, name="tz", steps=2))

# Side bars: closed loops round the inside of the forms, between the mats.
for y in (Y0 + 0.55, Y0 + 0.85, Y0 + 1.15):
    c = INNER + R + 0.009  # just outside the turned-up ends, inside the forms
    P(bar([(-c, y, -c), (c, y, -c), (c, y, c), (-c, y, c), (-c, y, -c + 0.3)], 0.008, REBAR, bend=0.06, name="side"))

# Chairs holding the top mat: bent bar stools with splayed feet.
for cx in (-2.0, 0.0, 2.0):
    for cz in (-2.0, 0.0, 2.0):
        if cx == 0 and cz == 0:
            continue
        lo, hi = yb + 2 * R, yc - R - 0.016
        for dz in (-0.2, 0.2):
            P(bar([(cx - 0.42, lo, cz + dz), (cx - 0.3, lo, cz + dz), (cx - 0.25, hi, cz + dz), (cx + 0.25, hi, cz + dz),
                   (cx + 0.3, lo, cz + dz), (cx + 0.42, lo, cz + dz)], 0.016, REBAR, bend=0.05, name="chair"))
        P(bar([(cx - 0.25, hi - 0.03, cz - 0.24), (cx - 0.25, hi - 0.03, cz + 0.24)], 0.012, REBAR, name="chair-tie"))
        P(bar([(cx + 0.25, hi - 0.03, cz - 0.24), (cx + 0.25, hi - 0.03, cz + 0.24)], 0.012, REBAR, name="chair-tie"))

# Cover blocks under the bottom mat.
for i in range(-2, 3):
    for j in range(-2, 3):
        P(rbox((0.07, COVER, 0.07), (i * 1.3 + 0.1, Y0, j * 1.3 - 0.1), SPACER, bevel=0.008, segs=1, base=True, name="spacer"))

# --- anchor legs and the setting frame ---
H = 1.0  # legs on a 2 m square
FRAME_Y = TOP + 0.45  # top of the legs' flange plates
BASE_Y = yb + R + 0.002
for sx in (-1, 1):
    for sz in (-1, 1):
        x, z = sx * H, sz * H
        # Base plate on the bottom mat, the leg, its four gussets, and its flange plate.
        P(rbox((0.46, 0.04, 0.46), (x, BASE_Y, z), LEG, bevel=0.006, base=True, name="baseplate"))
        P(rbox((0.22, FRAME_Y - 0.03 - BASE_Y - 0.04, 0.22), (x, BASE_Y + 0.04, z), LEG, bevel=0.012, base=True, name="leg"))
        for ang in range(4):
            a = ang * math.pi / 2
            ux, uz = math.cos(a), math.sin(a)
            gx, gz = x + ux * 0.17, z + uz * 0.17
            # A triangular gusset: a thin plate, its top edge sloped.
            gus = rbox((0.12 if ux else 0.016, 0.22, 0.016 if ux else 0.12), (gx, BASE_Y + 0.04, gz), LEG, bevel=0.003, base=True, name="gusset")
            # Taper it: pull its top outer corner down.
            for v in gus.data.vertices:
                px, pz, py = v.co.x, -v.co.y, v.co.z
                out = (px - x) * ux + (pz - z) * uz
                if py > BASE_Y + 0.15:
                    v.co.z = BASE_Y + 0.04 + 0.22 * (1 - max(0.0, (out - 0.11) / 0.12) * 0.85)
            P(gus)
        # Pour line: a band of grey paint ends where the concrete will (galvanised above).
        P(rbox((0.232, 0.06, 0.232), (x, TOP - 0.03, z), mat("pour-line", 0x5d6266, 0.6, 0.3), bevel=0.004, base=True, name="band"))
        P(rbox((0.34, 0.03, 0.34), (x, FRAME_Y - 0.03, z), LEG, bevel=0.005, base=True, name="flange"))

# Setting frame: two I-beams across x over the legs, two along z between them, X-braced, bolted.
BD, BF, TF, TW = 0.28, 0.16, 0.016, 0.011


def ibeam(length, centre, along_x, name="ibeam"):
    x, y, z = centre
    out = []
    for yy in (y, y + BD - TF):
        out.append(rbox((length, TF, BF) if along_x else (BF, TF, length), (x, yy, z), FRAME, bevel=0.004, base=True, name=name))
    out.append(rbox((length, BD - 2 * TF, TW) if along_x else (TW, BD - 2 * TF, length), (x, y + TF, z), FRAME, bevel=0.003, base=True, name=name))
    return out


for s in (-1, 1):
    parts.extend(ibeam(2 * H + 0.6, (0, FRAME_Y, s * H), True))
    parts.extend(ibeam(2 * H - BF - 0.004, (s * H, FRAME_Y, 0), False))
    # End plates on the long beams.
    for e in (-1, 1):
        P(rbox((0.016, BD, BF + 0.02), (e * (H + 0.3), FRAME_Y, s * H), FRAME, bevel=0.003, base=True, name="endplate"))
    # Lifting lugs welded out from the long beams' outer sides, under the top flange, shackle pins in.
    for lx in (-0.55, 0.55):
        lz = s * (H + BF / 2 + 0.05)
        P(rbox((0.02, 0.15, 0.12), (lx, FRAME_Y + 0.08, lz), FRAME, bevel=0.005, base=True, name="lug"))
        P(cylinder(0.022, 0.06, (lx, FRAME_Y + 0.155, lz + s * 0.015), BOLT, axis="X", verts=12, name="lug-pin"))
# Cross bracing: flat bars corner to corner, just under the top flanges.
for d in (-1, 1):
    a, b = (-H + 0.12, FRAME_Y + BD - 0.05, d * (-H + 0.12)), (H - 0.12, FRAME_Y + BD - 0.05, d * (H - 0.12))
    P(member(a, b, 0.012, 0.09, FRAME, bevel=0.003, name="xbrace"))
# Four bolts at each leg, through its flange plate either side of the beams: nuts on top.
for sx in (-1, 1):
    for sz in (-1, 1):
        for bx in (-0.12, 0.12):
            for bz in (-0.12, 0.12):
                X, Z = sx * H + bx, sz * H + bz
                P(cylinder(0.024, 0.022, (X, FRAME_Y + 0.011, Z), BOLT, axis="Y", verts=6, name="nut"))
                P(cylinder(0.011, 0.05, (X, FRAME_Y + 0.025, Z), BOLT, axis="Y", verts=8, name="bolt"))

base = node("base", parts, angle=40)
library_item(ITEM, [base], ao_floor=0.35, ao_distance=0.6)

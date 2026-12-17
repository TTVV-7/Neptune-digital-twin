"""Vibrating truss screed, 16 ft, resting on the side forms of a slab pour, modelled in Blender for the
library (npm run blender-model -- truss-screed-16ft).

An aluminium triangular truss: two screed blades along the bottom (a flat plate with its lip),
a round top chord, the diagonals and cross ties between them, end plates with the hand winches
(drum, crank) and their pull cables run out to the front and pinned, and the petrol power unit on
its frame at the middle (engine, recoil housing, fuel tank, muffler, throttle) driving the shaft
along the top chord through its bearing blocks and eccentric weight housings. It sits across two
side forms (2 x 8 timbers on edge, staked and braced).

    ~/.venvs/bpy/bin/python scripts/blender/library/truss-screed-16ft.py OUT_DIR
"""
import math
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from lib import bar, cylinder, library_item, mat, member, node, panel, rbox, reset  # noqa: E402

ITEM = dict(
    id="truss-screed-16ft",
    name="Vibrating truss screed, 16 ft (petrol power unit, hand winches) on slab side forms",
    category="Concrete & batching",
    keywords="truss screed vibrating screed concrete screed power screed strike off slab on grade floor slab pour "
    "screed bar vibratory screed winch screed concrete finishing paving road slab bridge deck",
    size=(5.481, 1.148, 3.01),
)

reset()
FT = 0.3048

ALU = mat("aluminium", 0xc4c9ce, 0.4, 0.45)
BLADE = mat("blade", 0xaab0b5, 0.35, 0.55)
ENGINE = mat("paint", 0xc8361f, 0.45, 0.2)
DARK = mat("dark", 0x2a2c2f, 0.6, 0.35)
BLACK = mat("black", 0x151617, 0.7, 0.2)
STEEL = mat("steel", 0x80868c, 0.45, 0.7)
TIMBER = mat("timber", 0xc19a63, 0.85)
STAKE = mat("stake", 0x9c7a4c, 0.9)
CABLE = mat("cable", 0x5c6166, 0.4, 0.8)
YELLOW = mat("yellow", 0xe5b31d, 0.5)

parts = []
P = parts.append

LEN = 16 * FT
HALF = LEN / 2
FORM_X = 2.3  # the side forms' centres
FORM_H = 0.184  # 2 x 8 on edge
BY = FORM_H  # the blades ride on the forms
BZ = 0.24  # blade centres, front and back
TY = BY + 0.48  # top chord

# --- side forms, staked and braced ---
for s in (-1, 1):
    x = s * FORM_X
    P(rbox((0.038, FORM_H, 3.0), (x, 0, 0), TIMBER, bevel=0.005, step=0.5, base=True, name="form"))
    for z in (-1.2, -0.4, 0.4, 1.2):
        P(rbox((0.04, 0.34, 0.04), (x + s * 0.04, 0, z), STAKE, bevel=0.005, base=True, name="stake"))
        P(member((x + s * 0.03, FORM_H - 0.03, z + 0.06), (x + s * 0.4, 0.032, z + 0.06), 0.03, 0.06, TIMBER, bevel=0.004, name="kicker"))

# --- the truss ---
for s in (-1, 1):
    z = s * BZ
    # Blade: a flat plate with a lip turned up on its outer edge, and a nose plate.
    P(rbox((LEN, 0.008, 0.15), (0, BY, z), BLADE, bevel=0.002, segs=1, base=True, name="blade"))
    P(rbox((LEN, 0.05, 0.008), (0, BY, z + s * 0.071), BLADE, bevel=0.002, segs=1, base=True, name="blade-lip"))
    P(rbox((LEN, 0.04, 0.035), (0, BY + 0.008, z - s * 0.02), ALU, bevel=0.006, base=True, name="bottom-chord"))
P(cylinder(0.035, LEN, (0, TY, 0), ALU, axis="X", verts=20, name="top-chord"))
# Diagonals from each bottom chord up to the top chord, zig-zag; cross ties between the bottoms.
n = 12
for i in range(n + 1):
    x = -HALF + 0.12 + i * (LEN - 0.24) / n
    for s in (-1, 1):
        if i < n:
            x2 = -HALF + 0.12 + (i + 0.5) * (LEN - 0.24) / n
            P(bar([(x, BY + 0.03, s * (BZ - 0.02)), (x2, TY - 0.02, 0)], 0.011, ALU, sides=8, name="diagonal"))
            x3 = -HALF + 0.12 + (i + 1) * (LEN - 0.24) / n
            P(bar([(x2, TY - 0.02, 0), (x3, BY + 0.03, s * (BZ - 0.02))], 0.011, ALU, sides=8, name="diagonal"))
    P(bar([(x, BY + 0.03, -(BZ - 0.02)), (x, BY + 0.03, BZ - 0.02)], 0.01, ALU, sides=8, name="tie"))
# End plates: a triangle closing each end.
for s in (-1, 1):
    x = s * (HALF - 0.02)
    P(panel([(-BZ - 0.08, BY + 0.01), (BZ + 0.08, BY + 0.01), (0.06, TY + 0.06), (-0.06, TY + 0.06)], x - 0.006, x + 0.006, ALU, bevel=0.004, name="endplate"))
    # The hand winch: a drum on the plate's outside, its crank and the cable out to the front.
    wx = x + s * 0.09
    P(cylinder(0.06, 0.1, (wx, BY + 0.2, 0), STEEL, axis="X", verts=20, name="drum"))
    for d in (-1, 1):
        P(cylinder(0.08, 0.008, (wx + d * 0.05, BY + 0.2, 0), STEEL, axis="X", verts=20, name="drum-flange"))
    P(rbox((0.05, 0.16, 0.08), (x + s * 0.03, BY + 0.12, 0), STEEL, bevel=0.008, base=True, name="winch-bracket"))
    P(bar([(wx + s * 0.06, BY + 0.2, 0), (wx + s * 0.08, BY + 0.2, 0), (wx + s * 0.08, BY + 0.36, -0.05), (wx + s * 0.13, BY + 0.36, -0.05)], 0.01, STEEL, bend=0.02, sides=8, name="crank"))
    P(cylinder(0.016, 0.09, (wx + s * 0.13, BY + 0.36, -0.05), BLACK, axis="X", verts=10, name="crank-grip"))
    P(bar([(wx, BY + 0.15, -0.04), (wx, 0.1, -0.6), (wx, 0.03, -1.45)], 0.004, CABLE, bend=0.2, sides=6, name="cable"))
    P(rbox((0.05, 0.3, 0.05), (wx, -0.0, -1.48), STAKE, bevel=0.006, base=True, name="anchor-pin"))
    P(cylinder(0.03, 0.04, (wx, 0.27, -1.48), YELLOW, axis="Y", verts=12, name="pin-cap"))
    # Handles for the crew, up off the end plate.
    P(bar([(x, TY - 0.05, -0.1), (x + s * 0.3, TY + 0.25, -0.1), (x + s * 0.3, TY + 0.25, 0.1), (x, TY - 0.05, 0.1)], 0.016, ALU, bend=0.05, sides=10, name="handle"))
    P(cylinder(0.022, 0.16, (x + s * 0.3, TY + 0.25, 0), BLACK, axis="Z", verts=12, name="grip"))

# --- the drive: shaft along the top chord, bearing blocks and eccentric housings ---
P(cylinder(0.014, LEN - 0.3, (0, TY + 0.07, 0), STEEL, axis="X", verts=10, name="shaft"))
for i in range(-3, 4):
    x = i * 0.68
    if i == 0:
        continue
    P(rbox((0.07, 0.07, 0.06), (x, TY + 0.03, 0), DARK, bevel=0.01, base=True, name="bearing"))
    P(cylinder(0.045, 0.06, (x + 0.08, TY + 0.07, 0), DARK, axis="X", verts=16, name="eccentric"))

# --- power unit on its frame at the middle ---
FY = TY + 0.03
P(rbox((0.5, 0.025, 0.5), (0, FY, 0), DARK, bevel=0.006, base=True, name="engine-plate"))
for s in (-1, 1):
    P(member((-0.22, BY + 0.04, s * (BZ - 0.02)), (-0.22, FY, s * 0.2), 0.03, 0.03, DARK, bevel=0.005, name="frame-leg"))
    P(member((0.22, BY + 0.04, s * (BZ - 0.02)), (0.22, FY, s * 0.2), 0.03, 0.03, DARK, bevel=0.005, name="frame-leg"))
EY = FY + 0.025
P(rbox((0.32, 0.22, 0.3), (0.0, EY, 0.02), DARK, bevel=0.03, base=True, name="crankcase"))
P(panel([(-0.17, EY + 0.2), (0.12, EY + 0.2), (0.15, EY + 0.32), (0.1, EY + 0.38), (-0.12, EY + 0.38), (-0.17, EY + 0.3)], -0.16, 0.12, ENGINE, bevel=0.025, name="tank"))
P(cylinder(0.03, 0.025, (-0.06, EY + 0.39, 0.0), BLACK, axis="Y", verts=14, name="filler"))
P(cylinder(0.14, 0.1, (0.2, EY + 0.15, 0.02), ENGINE, axis="X", verts=28, name="recoil"))
P(rbox((0.025, 0.04, 0.06), (0.26, EY + 0.13, -0.08), BLACK, bevel=0.006, base=True, name="starter-grip"))
P(rbox((0.12, 0.12, 0.12), (-0.25, EY + 0.06, 0.05), BLACK, bevel=0.02, base=True, name="air-cleaner"))
P(cylinder(0.05, 0.16, (-0.08, EY + 0.13, -0.2), STEEL, axis="X", verts=16, name="muffler"))
P(rbox((0.14, 0.08, 0.02), (-0.08, EY + 0.13, -0.27), BLACK, bevel=0.004, base=True, name="muffler-guard"))
P(rbox((0.04, 0.06, 0.03), (0.06, EY + 0.22, -0.17), BLACK, bevel=0.006, base=True, name="throttle"))
# Belt guard down to the shaft.
P(rbox((0.06, 0.12, 0.14), (0.24, TY + 0.02, 0), ENGINE, bevel=0.015, base=True, name="belt-guard"))

item = node("screed", parts, angle=40)
library_item(ITEM, [item], ao_floor=0.42, ao_distance=0.3)

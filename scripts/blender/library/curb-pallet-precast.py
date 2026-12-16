"""A pallet of precast concrete curbs, modelled in Blender for the library (npm run blender-model --
curb-pallet-precast).

Twenty-four 3 ft half-battered curb units (5 x 10 in, the batter and its arris showing at the
ends) laid on their backs four to a layer, each layer turned about from the one under it, timber
battens between the layers, on a timber pallet (deck boards on three bearers). Two steel bands
round the stack with corner boards under them, and a delivery tag.

    ~/.venvs/bpy/bin/python scripts/blender/library/curb-pallet-precast.py OUT_DIR
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from lib import library_item, mat, member, node, panel, rbox, reset  # noqa: E402

ITEM = dict(
    id="curb-pallet-precast",
    name="Precast concrete curbs on a pallet (24 × 3 ft half-battered units, banded)",
    category="Materials",
    keywords="curb kerb kerbs curbs precast curb units kerb stones half battered bullnose edging pallet of curbs "
    "concrete kerb pallet paving materials laydown delivery road curb",
    size=(1.0, 0.989, 1.156),
)

reset()

CONCRETE = mat("concrete", 0xb9b5ad, 0.92)
CONCRETE2 = mat("concrete-b", 0xaeaaa2, 0.92)
TIMBER = mat("timber", 0xb48d5c, 0.85)
BATTEN = mat("batten", 0xa07a4b, 0.88)
BAND = mat("band", 0x6f757b, 0.35, 0.8)
CORNER = mat("corner", 0xcfc6b4, 0.8)
TAG = mat("tag", 0xf2f2ea, 0.5)

parts = []
P = parts.append

L = 0.915  # unit length, across x
W, H = 0.255, 0.125  # laid on its back: 255 across z, 125 up
GAP = 0.012
DECK = 0.14  # pallet height

# --- pallet: three bearers along z, deck boards across x ---
PZ = 4 * W + 3 * GAP + 0.1
for x in (-0.42, 0.0, 0.42):
    P(rbox((0.1, 0.082, PZ), (x, 0.018, 0), TIMBER, bevel=0.008, base=True, name="bearer"))
n = 7
for i in range(n):
    z = -PZ / 2 + 0.07 + i * (PZ - 0.14) / (n - 1)
    P(rbox((1.0, 0.022, 0.12), (0, 0.1, z), TIMBER, bevel=0.005, base=True, name="deck"))
    P(rbox((1.0, 0.018, 0.1), (0, 0.0, z), TIMBER, bevel=0.004, base=True, name="bottom-board") if i in (0, 3, 6) else None)
parts[:] = [p for p in parts if p is not None]
# Fix the deck height to what the boards make.
DECK = 0.122


def curb(z0, y0, flip, material):
    """One unit laid on its back, its section at z0..z0 + W, y0..y0 + H; its face toward -z or +z."""
    # The upright section ( across, up ): back face at across = 0.125, the batter top front.
    up = [(0.0, 0.0), (0.125, 0.0), (0.125, 0.255), (0.06, 0.255), (0.052, 0.252), (0.0, 0.18)]
    prof = []
    for a, v in up:
        z = z0 + (v if not flip else W - v)
        y = y0 + (0.125 - a)
        prof.append((z, y))
    if flip:
        prof.reverse()
    return panel(prof, -L / 2, L / 2, material, bevel=0.006, name="curb")


layers = 6
y = DECK
for k in range(layers):
    for i in range(4):
        z0 = -(4 * W + 3 * GAP) / 2 + i * (W + GAP)
        P(curb(z0, y, k % 2 == 1, CONCRETE if (i + k) % 3 else CONCRETE2))
    y += H
    if k < layers - 1:
        for x in (-0.3, 0.3):
            P(member((x, y + 0.011, -PZ / 2 + 0.04), (x, y + 0.011, PZ / 2 - 0.04), 0.045, 0.022, BATTEN, bevel=0.004, name="batten"))
        y += 0.022
TOP = y

# --- banding: two straps round the stack, over corner boards ---
Z = (4 * W + 3 * GAP) / 2
for x in (-0.3, 0.3):
    t = 0.003
    for zz in (-Z - 0.006, Z + 0.006):
        P(rbox((0.02, TOP - 0.1, t), (x, 0.1, zz), BAND, bevel=0.001, segs=1, base=True, name="band"))
    P(rbox((0.02, t, 2 * Z + 0.012), (x, TOP + 0.004, 0), BAND, bevel=0.001, segs=1, base=True, name="band"))
    P(rbox((0.02, t, 2 * Z + 0.012), (x, 0.097, 0), BAND, bevel=0.001, segs=1, base=True, name="band"))
    for s in (-1, 1):
        # Corner boards: an L on each top edge under the strap.
        P(rbox((0.07, 0.006, 0.05), (x, TOP, s * (Z - 0.025)), CORNER, bevel=0.002, segs=1, base=True, name="corner"))
        P(rbox((0.07, 0.05, 0.006), (x, TOP - 0.05, s * (Z + 0.003)), CORNER, bevel=0.002, segs=1, base=True, name="corner"))
# A delivery tag on the front, stapled to the top batten.
P(rbox((0.14, 0.1, 0.004), (0.15, TOP - 0.25, -Z - 0.012), TAG, bevel=0.001, segs=1, base=True, name="tag"))

item = node("curbs", parts, angle=40)
library_item(ITEM, [item], ao_floor=0.42, ao_distance=0.25)

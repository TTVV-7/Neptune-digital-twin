"""Two railcar wheelsets stored on a short length of track, modelled in Blender for the library (npm
run blender-model -- rail-wheelsets-stored).

Each wheelset is lathed: 36 in wheels (hub, dished plate, rim, the tread's taper and its flange)
pressed on an axle, with a tapered roller bearing outside each wheel under its cast adapter (end
cap and cap screws). They stand on a 12 ft piece of track (rails with their real head, web and
foot, tie plates and spikes on four timber ties), chocked with timber wedges at each wheel.

    ~/.venvs/bpy/bin/python scripts/blender/library/rail-wheelsets-stored.py OUT_DIR
"""
import math
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import bpy  # noqa: E402
from mathutils import Matrix  # noqa: E402
from lib import cylinder, lathe, library_item, mat, member, node, panel, rbox, reset  # noqa: E402

ITEM = dict(
    id="rail-wheelsets-stored",
    name="Railcar wheelsets, pair (36 in wheels, roller bearings) on a 12 ft length of track, chocked",
    category="Rail",
    keywords="wheelset wheel set railcar wheels axle wheels freight car wheels rail wheels bogie truck wheels "
    "roller bearing journal spare wheelset storage track chock rail yard maintenance",
    size=(2.6, 1.31, 3.658),
)

reset()
IN = 0.0254

STEEL = mat("wheel-steel", 0x3d3a37, 0.55, 0.6)
TREAD = mat("tread", 0x9b9690, 0.3, 0.9)
AXLE = mat("axle", 0x4a4744, 0.5, 0.6)
BEARING = mat("bearing", 0x2b2d30, 0.5, 0.5)
RAIL = mat("rail", 0x6a4c3a, 0.75, 0.45)
RAILHEAD = mat("railhead", 0xa7a39d, 0.3, 0.85)
TIE = mat("timber", 0x5b4a3a, 0.9)
PLATE = mat("plate", 0x4b3a30, 0.7, 0.5)
CHOCK = mat("chock", 0xb48a55, 0.85)
YELLOW = mat("paint-yellow", 0xe0b21b, 0.5)

parts = []
P = parts.append


def turn_y(o, angle):
    """Turn a part about the game's y axis (Blender's z) through the origin."""
    o.data.transform(Matrix.Rotation(angle, 4, "Z"))
    o.data.update()
    return o


def moved(o, x=0.0, y=0.0, z=0.0):
    o.data.transform(Matrix.Translation((x, -z, y)))
    o.data.update()
    return o


# --- track: four ties, two rails, tie plates and spikes ---
TIE_H = 0.18
GAUGE = 1.435
RC = GAUGE / 2 + 0.035  # rail centres
RAIL_LEN = 12 * 0.3048
for z in (-1.4, -0.47, 0.47, 1.4):
    P(rbox((2.6, TIE_H, 0.23), (0, 0, z), TIE, bevel=0.012, step=0.3, base=True, name="tie"))
# Rail section (half-width x, height y) about its centre line; the foot 140 mm, head 70 mm, 170 mm tall.
half = [(0.0, 0.0), (0.07, 0.0), (0.07, 0.008), (0.06, 0.018), (0.012, 0.03), (0.009, 0.04), (0.009, 0.115), (0.014, 0.13),
        (0.035, 0.135), (0.036, 0.16), (0.03, 0.17), (0.0, 0.172)]
section = [(x, y) for x, y in half] + [(-x, y) for x, y in reversed(half[1:-1])]
for s in (-1, 1):
    y0 = TIE_H + 0.016  # on its tie plates
    # panel() takes a profile in (z, y) and makes it solid across x: draw the section in (z, y), then turn it.
    r = panel([(x, y0 + y) for x, y in section], -RAIL_LEN / 2, RAIL_LEN / 2, RAIL, bevel=0.003, name="rail")
    turn_y(r, math.pi / 2)
    moved(r, x=s * RC)
    P(r)
    P(rbox((0.064, 0.006, RAIL_LEN), (s * RC, y0 + 0.166, 0), RAILHEAD, bevel=0.002, segs=1, base=True, name="railhead"))
    for z in (-1.4, -0.47, 0.47, 1.4):
        P(rbox((0.36, 0.016, 0.19), (s * RC, TIE_H, z), PLATE, bevel=0.004, segs=1, base=True, name="tieplate"))
        for dx in (-0.09, 0.09):
            for dz in (-0.05, 0.05):
                P(rbox((0.016, 0.03, 0.016), (s * RC + dx, TIE_H + 0.016, z + dz), PLATE, bevel=0.003, segs=1, base=True, name="spike"))
                P(rbox((0.03, 0.008, 0.022), (s * RC + dx - 0.005 * (1 if dx > 0 else -1), TIE_H + 0.046, z + dz), PLATE, bevel=0.002, segs=1, base=True, name="spike-head"))
RAIL_TOP = TIE_H + 0.016 + 0.172

# --- wheelsets ---
WR = 18 * IN  # 36 in wheel: tread radius
BB = 1.36  # back to back of the wheels
WY = RAIL_TOP + WR  # axle centre
xi = BB / 2  # wheel's inside face


def wheel_profile(s):
    """The wheel's section ( r, x ), from the bore round to the bore, for the wheel on side s."""
    pts = [(0.095, xi - 0.04), (0.16, xi - 0.04), (0.175, xi - 0.02), (0.2, xi + 0.0), (0.33, xi + 0.04),  # hub, plate's back
           (0.37, xi + 0.025), (0.41, xi + 0.0),  # rim's inner face
           (WR + 0.012, xi + 0.0), (WR + 0.026, xi + 0.006), (WR + 0.028, xi + 0.014),  # flange
           (WR + 0.02, xi + 0.024), (WR + 0.004, xi + 0.034), (WR, xi + 0.045),  # its root into the tread
           (WR - 0.006, xi + 0.14), (WR - 0.014, xi + 0.145),  # tread, tapered, its outer chamfer
           (0.39, xi + 0.145), (0.35, xi + 0.13), (0.22, xi + 0.16), (0.185, xi + 0.19), (0.16, xi + 0.2),  # rim front, plate dish, hub
           (0.095, xi + 0.2), (0.095, xi - 0.04)]
    return [(r, s * x) for r, x in pts]


BEAR_X0, BEAR_X1 = xi + 0.2, xi + 0.44
for wz in (-0.8, 0.8):
    for s in (-1, 1):
        w = lathe(wheel_profile(s), STEEL, segments=48, name="wheel", axis="X")
        moved(w, y=WY, z=wz)
        P(w)
        # The tread's bright band.
        band = lathe([(WR + 0.001, s * (xi + 0.05)), (WR - 0.005, s * (xi + 0.135))], TREAD, segments=48, name="tread", axis="X")
        moved(band, y=WY, z=wz)
        P(band)
        # Bearing: the cup, its seals, end cap and cap screws; the adapter on top.
        b = lathe([(0.0, s * BEAR_X0), (0.085, s * BEAR_X0), (0.1, s * (BEAR_X0 + 0.01)), (0.12, s * (BEAR_X0 + 0.03)), (0.12, s * (BEAR_X1 - 0.03)),
                   (0.1, s * (BEAR_X1 - 0.01)), (0.09, s * BEAR_X1), (0.0, s * BEAR_X1)], BEARING, segments=36, name="bearing", axis="X")
        moved(b, y=WY, z=wz)
        P(b)
        P(cylinder(0.085, 0.03, (s * (BEAR_X1 + 0.012), WY, wz), BEARING, axis="X", verts=32, name="endcap"))
        for k in range(3):
            a = 2 * math.pi * k / 3 + 0.5
            P(cylinder(0.014, 0.02, (s * (BEAR_X1 + 0.03), WY + 0.05 * math.sin(a), wz + 0.05 * math.cos(a)), AXLE, axis="X", verts=6, name="capscrew"))
        P(rbox((0.2, 0.08, 0.2), (s * (BEAR_X0 + 0.12), WY + 0.105, wz), BEARING, bevel=0.015, base=True, name="adapter"))
        P(rbox((0.2, 0.02, 0.06), (s * (BEAR_X0 + 0.12), WY + 0.08, wz - 0.1), BEARING, bevel=0.005, base=True, name="adapter-lug"))
        P(rbox((0.2, 0.02, 0.06), (s * (BEAR_X0 + 0.12), WY + 0.08, wz + 0.1), BEARING, bevel=0.005, base=True, name="adapter-lug"))
    # Axle: wheel seats, the body between, the journals out to the bearings.
    a = lathe([(0.0, -BEAR_X0), (0.09, -BEAR_X0), (0.095, -(xi + 0.2)), (0.097, -(xi - 0.04)), (0.092, -(xi - 0.08)), (0.085, -0.4),
               (0.083, 0.0), (0.085, 0.4), (0.092, xi - 0.08), (0.097, xi - 0.04), (0.095, xi + 0.2), (0.09, BEAR_X0), (0.0, BEAR_X0)],
              AXLE, segments=32, name="axle", axis="X")
    moved(a, y=WY, z=wz)
    P(a)
    # A yellow stencil band on the axle body (inspected).
    st = lathe([(0.0845, -0.05), (0.0845, 0.05)], YELLOW, segments=32, name="stencil", axis="X")
    moved(st, y=WY, z=wz)
    P(st)
    # Timber chocks either side of each wheel on the rail head.
    for s in (-1, 1):
        for d in (-1, 1):
            # Its sloped face against the tread, square at the back.
            prof = [(wz + d * 0.2, RAIL_TOP), (wz + d * 0.5, RAIL_TOP), (wz + d * 0.5, RAIL_TOP + 0.13), (wz + d * 0.34, RAIL_TOP + 0.13)]
            if d < 0:
                prof = list(reversed(prof))
            P(panel(prof, s * RC - 0.06, s * RC + 0.06, CHOCK, bevel=0.01, name="chock"))

item = node("wheelsets", parts, angle=40)
library_item(ITEM, [item], ao_floor=0.4, ao_distance=0.35)

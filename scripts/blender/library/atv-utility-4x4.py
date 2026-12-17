"""Utility ATV (quad bike), 4x4, with front and rear racks, modelled in Blender for the library (npm run
blender-model -- atv-utility-4x4).

Moulded body panels made from side profiles: the front fender piece with its nose, headlights and
grille, the rear fender piece, the tank and centre body, the seat, and the footwells with their
treads; under it, the tube frame, skid plate, engine with its fins, and the exhaust to a muffler at
the back. Double A-arm front suspension and the rear arms with coil-over shocks (the springs are
real helices), four lugged 25 in tyres on steel wheels with their lug nuts, tubular racks front and
rear, a front bumper, the handlebar with its pod, grips and levers, and a tow hitch.

    ~/.venvs/bpy/bin/python scripts/blender/library/atv-utility-4x4.py OUT_DIR
"""
import math
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import bpy  # noqa: E402
from mathutils import Matrix  # noqa: E402
from lib import bar, cylinder, lathe, library_item, mat, member, node, panel, rbox, reset, sphere  # noqa: E402

ITEM = dict(
    id="atv-utility-4x4",
    name="ATV, utility quad bike (4x4, 500 cc class) with front and rear racks",
    category="Vehicles",
    keywords="atv quad quad bike four wheeler 4x4 all terrain vehicle utility atv farm quad site quad survey "
    "inspection vehicle off road racks tow hitch",
    size=(1.2, 1.12, 2.199),
)

reset()

PAINT = mat("paint", 0x3d5a2c, 0.4, 0.1)
BLACK = mat("black", 0x1c1d1f, 0.6, 0.2)
SEAT = mat("seat", 0x222325, 0.75)
FRAME = mat("frame", 0x2a2c2f, 0.5, 0.5)
RUBBER = mat("rubber", 0x18191b, 0.9)
WHEEL = mat("rim", 0x3a3d40, 0.45, 0.6)
STEEL = mat("steel", 0x8d9399, 0.4, 0.75)
CHROME = mat("chrome", 0xc8cdd2, 0.2, 0.95)
SPRING = mat("spring", 0xc23a1e, 0.45, 0.3)
LIGHT = mat("headlight", 0xf2f8ff, 0.2, emit=0xdfefff, strength=0.8)
TAIL = mat("taillight", 0xff2a2a, 0.3, emit=0xff1a1a, strength=0.6)
ENGINE = mat("engine", 0x55595e, 0.5, 0.6)

parts = []
P = parts.append

TR = 0.318  # tyre radius (25 in)
WY = TR + 0.015  # wheel centres: the lugs stand the tyre up off its carcass
FZ, RZ = -0.64, 0.64  # axles
FX, RX = 0.43, 0.44  # wheel centres across
FW, RW = 0.2, 0.25  # tyre widths


def apply(o, x=0.0, y=0.0, z=0.0):
    o.data.transform(Matrix.Translation((x, -z, y)))
    o.data.update()
    return o


def wheel(x, z, w, s):
    """A lugged tyre on a steel wheel, its outside toward side s."""
    hw = w / 2
    tyre = lathe([(0.15, -hw + 0.02), (0.2, -hw), (0.27, -hw - 0.005), (TR - 0.03, -hw + 0.01), (TR, -hw + 0.04),
                  (TR, hw - 0.04), (TR - 0.03, hw - 0.01), (0.27, hw + 0.005), (0.2, hw), (0.15, hw - 0.02)],
                 RUBBER, segments=40, name="tyre", axis="X")
    P(apply(tyre, x, WY, z))
    # Lugs: chevrons in two rows round the tread.
    n = 18
    for i in range(n):
        for side in (-1, 1):
            a = 2 * math.pi * (i + (0.5 if side > 0 else 0)) / n
            lx = x + side * hw * 0.42
            y, zz = WY + (TR + 0.004) * math.sin(a), z + (TR + 0.004) * math.cos(a)
            P(rbox((hw * 0.72, 0.022, 0.045), (lx, y, zz), RUBBER, bevel=0.005, segs=1, name="lug", rot=(-a + math.pi / 2, 0, 0)))
    # The steel wheel: a dish, its hub, the lug nuts on the outside.
    rim = lathe([(0.0, s * 0.02), (0.06, s * 0.02), (0.1, s * 0.035), (0.15, s * (hw - 0.06)), (0.155, s * (hw - 0.03)),
                 (0.155, -s * (hw - 0.03)), (0.15, -s * (hw - 0.02))], WHEEL, segments=32, name="rim", axis="X")
    P(apply(rim, x, WY, z))
    P(cylinder(0.05, 0.05, (x + s * 0.03, WY, z), STEEL, axis="X", verts=16, name="hub"))
    for k in range(4):
        a = 2 * math.pi * k / 4 + math.pi / 4
        P(cylinder(0.009, 0.03, (x + s * 0.045, WY + 0.04 * math.sin(a), z + 0.04 * math.cos(a)), CHROME, axis="X", verts=6, name="nut"))


for s in (-1, 1):
    wheel(s * FX, FZ, FW, s)
    wheel(s * RX, RZ, RW, s)


def coil(a, b, r, turns, wire):
    """A coil spring between game points a and b (nearly upright), radius r."""
    pts = []
    n = int(turns * 10)
    for i in range(n + 1):
        t = i / n
        ang = 2 * math.pi * turns * t
        pts.append((a[0] + (b[0] - a[0]) * t + r * math.cos(ang), a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + r * math.sin(ang)))
    return bar(pts, wire, SPRING, bend=0.0, sides=6, name="spring")


def shock(a, b):
    P(bar([a, b], 0.014, CHROME, sides=10, name="shock-rod"))
    mid = tuple(a[i] + (b[i] - a[i]) * 0.55 for i in range(3))
    P(bar([mid, b], 0.024, BLACK, sides=12, name="shock-body"))
    P(coil(tuple(a[i] + (b[i] - a[i]) * 0.12 for i in range(3)), tuple(a[i] + (b[i] - a[i]) * 0.85 for i in range(3)), 0.04, 6, 0.007))


# --- frame, skid plate, suspension ---
for s in (-1, 1):
    P(bar([(s * 0.14, 0.3, -0.95), (s * 0.14, 0.26, -0.6), (s * 0.14, 0.26, 0.6), (s * 0.14, 0.32, 0.95)], 0.02, FRAME, bend=0.1, sides=10, name="frame-rail"))
    P(bar([(s * 0.14, 0.3, -0.75), (s * 0.13, 0.62, -0.55), (s * 0.13, 0.62, 0.5), (s * 0.14, 0.32, 0.75)], 0.018, FRAME, bend=0.1, sides=10, name="frame-upper"))
    # Front double A-arms out to the knuckle, the shock from the lower arm up to the frame.
    for y, d in ((0.24, 0.0), (0.38, 0.0)):
        P(bar([(s * 0.14, y + 0.02, FZ - 0.12), (s * (FX - 0.11), y, FZ), (s * 0.14, y + 0.02, FZ + 0.12)], 0.013, FRAME, bend=0.03, sides=8, name="a-arm"))
    P(rbox((0.05, 0.2, 0.06), (s * (FX - 0.1), 0.22, FZ), FRAME, bevel=0.01, base=True, name="knuckle"))
    shock((s * (FX - 0.16), 0.27, FZ + 0.02), (s * 0.18, 0.64, FZ + 0.08))
    # Rear arms and shocks.
    for y in (0.24, 0.38):
        P(bar([(s * 0.14, y + 0.02, RZ - 0.12), (s * (RX - 0.13), y, RZ), (s * 0.14, y + 0.02, RZ + 0.1)], 0.014, FRAME, bend=0.03, sides=8, name="rear-arm"))
    P(rbox((0.06, 0.2, 0.08), (s * (RX - 0.12), 0.22, RZ), FRAME, bevel=0.01, base=True, name="carrier"))
    shock((s * (RX - 0.18), 0.27, RZ - 0.02), (s * 0.18, 0.66, RZ - 0.1))
    # Drive shafts out to the hubs in their boots.
    P(bar([(s * 0.12, TR, FZ), (s * (FX - 0.08), TR, FZ)], 0.016, STEEL, sides=8, name="halfshaft"))
    P(bar([(s * 0.12, TR, RZ), (s * (RX - 0.1), TR, RZ)], 0.018, STEEL, sides=8, name="halfshaft"))
P(rbox((0.36, 0.015, 1.5), (0, 0.22, 0.0), STEEL, bevel=0.004, base=True, name="skid-plate"))
for z in (FZ, RZ):
    P(rbox((0.24, 0.18, 0.2), (0, 0.24, z), ENGINE, bevel=0.03, base=True, name="diff"))
# Engine and its fins, under the seat.
P(rbox((0.3, 0.3, 0.42), (0, 0.24, 0.05), ENGINE, bevel=0.03, base=True, name="engine"))
P(rbox((0.2, 0.18, 0.2), (0.0, 0.52, -0.05), ENGINE, bevel=0.02, base=True, name="cylinder", rot=(-0.3, 0, 0)))
for i in range(5):
    P(rbox((0.24, 0.012, 0.24), (0.0, 0.56 + i * 0.03, -0.07 - i * 0.01), ENGINE, bevel=0.003, segs=1, base=True, name="fin", rot=(-0.3, 0, 0)))
P(bar([(0.08, 0.62, -0.13), (0.2, 0.52, -0.05), (0.26, 0.5, 0.4), (0.27, 0.56, 0.68)], 0.024, STEEL, bend=0.08, sides=10, name="exhaust"))
P(cylinder(0.065, 0.36, (0.27, 0.58, 0.8), BLACK, axis="Z", verts=20, name="muffler"))
P(cylinder(0.022, 0.05, (0.27, 0.58, 1.0), STEEL, axis="Z", verts=10, name="tailpipe"))

# --- body panels from side profiles ---


def arc(zc, yc, r, a0, a1, n=12):
    return [(zc + r * math.cos(math.radians(a)), yc + r * math.sin(math.radians(a))) for a in [a0 + (a1 - a0) * i / n for i in range(n + 1)]]


def fender(zc, flat, a0, a1, extra_front=(), extra_back=()):
    outer = [(z, min(y, flat)) for z, y in arc(zc, TR, TR + 0.13, a0, a1)]
    inner = [(z, min(y, flat - 0.05)) for z, y in arc(zc, TR, TR + 0.085, a1, a0)]
    return list(extra_back) + outer + list(extra_front) + inner


# Front fender piece, both sides, a nose between them.
for s in (-1, 1):
    P(panel(fender(FZ, 0.7, 20, 165), *sorted((s * 0.24, s * 0.6)), PAINT, bevel=0.02, name="front-fender"))
    P(panel(fender(RZ, 0.72, 15, 160), *sorted((s * 0.24, s * 0.6)), PAINT, bevel=0.02, name="rear-fender"))
# Footwells joining the fenders, with their treads.
for s in (-1, 1):
    P(panel([(-0.3, 0.48), (-0.26, 0.42), (0.24, 0.42), (0.3, 0.5), (0.33, 0.46), (0.26, 0.36), (-0.27, 0.36), (-0.34, 0.45)],
            *sorted((s * 0.22, s * 0.56)), PAINT, bevel=0.015, name="footwell"))
    for i in range(6):
        P(rbox((0.28, 0.012, 0.02), (s * 0.4, 0.425, FZ + 0.45 + i * 0.09), BLACK, bevel=0.003, segs=1, base=True, name="tread"))
# Nose and tank: the middle panel, from the front bumper's back over the tank to under the seat.
P(panel([(-1.0, 0.36), (-1.03, 0.5), (-0.98, 0.64), (-0.8, 0.72), (-0.5, 0.78), (-0.4, 0.88), (-0.22, 0.86), (-0.12, 0.76), (0.66, 0.74),
         (0.95, 0.7), (1.02, 0.56), (0.96, 0.44), (0.6, 0.5), (-0.1, 0.5), (-0.7, 0.44)], -0.26, 0.26, PAINT, bevel=0.03, name="body"))
# Grille and headlights in the nose.
P(rbox((0.3, 0.12, 0.03), (0, 0.4, -1.03), BLACK, bevel=0.01, base=True, name="grille"))
for s in (-1, 1):
    P(rbox((0.13, 0.07, 0.04), (s * 0.16, 0.56, -1.0), BLACK, bevel=0.015, base=True, name="lamp-housing", rot=(0.25, 0, 0)))
    P(rbox((0.11, 0.05, 0.01), (s * 0.16, 0.57, -1.025), LIGHT, bevel=0.008, base=True, name="headlight", rot=(0.25, 0, 0)))
    P(rbox((0.08, 0.04, 0.02), (s * 0.12, 0.6, 1.0), TAIL, bevel=0.008, base=True, name="taillight"))
# Seat.
P(panel([(-0.12, 0.75), (0.64, 0.75), (0.66, 0.82), (0.6, 0.88), (0.0, 0.9), (-0.12, 0.84)], -0.17, 0.17, SEAT, bevel=0.04, name="seat"))
# Fuel cap on the tank.
P(cylinder(0.035, 0.02, (0.0, 0.87, -0.3), BLACK, axis="Y", verts=16, name="fuel-cap"))

# --- handlebar, pod, grips, levers ---
P(bar([(0, 0.82, -0.42), (0, 1.0, -0.36)], 0.02, FRAME, sides=10, name="steering"))
P(rbox((0.28, 0.08, 0.14), (0, 0.98, -0.38), BLACK, bevel=0.03, base=True, name="pod"))
P(rbox((0.1, 0.05, 0.01), (0, 1.02, -0.455), mat("dash", 0x2f3a3f, 0.3, emit=0x6fb0c8, strength=0.2), bevel=0.005, base=True, name="dash", rot=(0.4, 0, 0)))
P(bar([(-0.42, 1.08, -0.26), (-0.3, 1.06, -0.33), (-0.12, 1.04, -0.37), (0.12, 1.04, -0.37), (0.3, 1.06, -0.33), (0.42, 1.08, -0.26)],
      0.012, CHROME, bend=0.1, sides=10, name="handlebar"))
for s in (-1, 1):
    P(member((s * 0.33, 1.065, -0.315), (s * 0.45, 1.085, -0.245), 0.04, 0.04, RUBBER, bevel=0.015, name="grip"))
    P(bar([(s * 0.25, 1.06, -0.36), (s * 0.34, 1.05, -0.42)], 0.007, BLACK, sides=6, name="lever"))
    P(rbox((0.05, 0.04, 0.04), (s * 0.24, 1.04, -0.35), BLACK, bevel=0.01, base=True, name="switch"))

# --- racks: tubes over the fenders, the front bumper, the hitch ---
for z0, z1, y, legs in ((-1.04, -0.42, 0.8, (-0.95, -0.5)), (0.5, 1.05, 0.82, (0.6, 0.98))):
    P(bar([(-0.5, y, z0), (0.5, y, z0), (0.5, y, z1), (-0.5, y, z1), (-0.5, y, z0)], 0.013, BLACK, bend=0.05, sides=8, name="rack"))
    for i in range(1, 6):
        x = -0.5 + i / 6
        P(bar([(x, y + 0.005, z0), (x, y + 0.005, z1)], 0.009, BLACK, sides=6, name="rack-slat"))
    P(bar([(-0.5, y, (z0 + z1) / 2), (0.5, y, (z0 + z1) / 2)], 0.009, BLACK, sides=6, name="rack-cross"))
    for s in (-1, 1):
        for lz in legs:
            P(bar([(s * 0.45, y, lz), (s * 0.43, y - 0.1, lz)], 0.011, BLACK, sides=6, name="rack-leg"))
P(bar([(-0.24, 0.3, -1.0), (-0.24, 0.32, -1.1), (-0.18, 0.6, -1.1), (0.18, 0.6, -1.1), (0.24, 0.32, -1.1), (0.24, 0.3, -1.0)], 0.02, BLACK, bend=0.06, sides=10, name="bumper"))
P(bar([(-0.18, 0.45, -1.1), (0.18, 0.45, -1.1)], 0.015, BLACK, sides=8, name="bumper-bar"))
P(rbox((0.07, 0.06, 0.16), (0, 0.27, 1.0), FRAME, bevel=0.01, base=True, name="hitch"))
P(sphere(0.025, (0, 0.36, 1.05), CHROME, segs=12, rings=8, name="hitch-ball"))

atv = node("atv", parts, angle=40)
library_item(ITEM, [atv], ao_floor=0.42, ao_distance=0.3)

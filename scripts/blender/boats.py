"""World Drive's boats and ships, modelled in Blender: every kind the game draws on the water, for the
real and made-up ships (src/drive-app/ships.js) and City Drive's harbours (city/harbour.js), each at its
usual size, the bow along +z, port +x, up +y, the waterline at y 0. shipyard.py lofts the hulls from
each boat's own lines and builds the cabins, with their windows set into them.

The small craft go in boats.glb, the rest in ships.glb. Each kind is two nodes: the model itself, and '<kind>-far', the light one it's drawn with far off.
Materials' names say what paints them: 'hull', 'band' (the stripe under the deck's edge) and 'top' (the
superstructure) take a boat's paint (ship-art.js); the rest keep their own colour. Each material's
roughness and metalness reach the game too. Each node's extras give its length and beam and its
lights' places (mast, port, stern, windows).

    ~/bl/bin/python scripts/blender/boats.py OUT_DIR [kind ...]
    node scripts/pack-ride-art.mjs --light OUT_DIR/boats.glb OUT_DIR/ships.glb

PREVIEW=1 also renders each to OUT_DIR/<kind>.png. Kinds: runabout, rib, pleasure, yacht, sailing (sails
stowed), sailing-up (sails set), fishing, tug, pilot, ferry, fast, work, navy, icebreaker, cargo,
tanker, passenger.
"""
import json
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import bake_ao, export, join, mat, reset, shoot, studio, tris  # noqa: E402
from shipyard import Hull, State, ball, block, cabin, clamp, drum, full, mix, moved, pipe, rail, ring, sheet  # noqa: E402

import bpy  # noqa: E402

OUT = sys.argv[1]
ONLY = sys.argv[2:]
reset()

HULL = mat("hull", 0x283a57, 0.28)
BAND = mat("band", 0xf4f4f2, 0.3)
TOP = mat("top", 0xf6f6f3, 0.38)
WHITE = mat("white", 0xf1f1ee, 0.35)
BOOT = mat("boot", 0x20262e, 0.45)
FOUL = mat("bottom", 0x6e241e, 0.8)
FOUL_BLUE = mat("bottom_blue", 0x1f3a55, 0.8)
DECK = mat("deck", 0x7c8784, 0.9)
GREEN_DECK = mat("green_deck", 0x4c6b5a, 0.9)
RED_DECK = mat("red_deck", 0x84392f, 0.9)
NONSKID = mat("nonskid", 0xd5d5ce, 0.85)
TEAK = mat("teak", 0xa67c50, 0.75)
TEAK_DARK = mat("teak_dark", 0x7b5a3a, 0.7)
GLASS = mat("glass", 0x16222c, 0.06)
SCREEN = mat("screen", 0x35505e, 0.06)
DARK = mat("dark", 0x24272b, 0.5)
BLACK = mat("black", 0x111214, 0.35)
GREY = mat("grey", 0x8f969b, 0.6)
STEEL = mat("steel", 0xc9ced2, 0.25, 0.35)
CUSHION = mat("cushion", 0xe8e0cf, 0.8)
CUSHION_DARK = mat("cushion_dark", 0x46525c, 0.8)
ORANGE = mat("orange", 0xf0641a, 0.5)
RED = mat("red", 0xb3261e, 0.45)
LAMP_RED = mat("lamp_red", 0xd8221c, 0.3)
LAMP_GREEN = mat("lamp_green", 0x1d9c4a, 0.3)
YELLOW = mat("yellow", 0xe0a92a, 0.5)
NET = mat("net", 0x2f6f5c, 0.95)
ROPE = mat("rope", 0xb9a67f, 0.95)
RUBBER = mat("rubber", 0x1a1b1c, 0.9)
TUBE = mat("tube", 0x33383d, 0.6)
SAIL = mat("sail", 0xf3f0e8, 0.8)
COVER = mat("cover", 0x25456b, 0.85)
WOOD = mat("wood", 0x8a6844, 0.85)
BOXES = [mat(f"box{i}", c, 0.65) for i, c in enumerate([0x9c3b2e, 0x2f5f8f, 0x3d7a56, 0xb98a3a, 0x7a8288, 0xa8552a, 0x1f4a63, 0xd2d2cc, 0x6b2f3a])]

SIDES = (1, -1)


def lamps(x, y, z, k=1.0):
    return [block((0.1 * k, 0.12 * k, 0.2 * k), (s * x, y, z), m, 0.02 * k) for s, m in ((1, LAMP_RED), (-1, LAMP_GREEN))] if full() else []


def cleats(h, places, k=1.0):
    out = []
    if full():
        for u in places:
            for s in SIDES:
                x, y, z = h.at(u, None, -0.13 * k)
                out += [pipe([(s * x, y + 0.1 * k, z - 0.13 * k), (s * x, y + 0.1 * k, z + 0.13 * k)], 0.018 * k, STEEL, 5), block((0.05 * k, 0.1 * k, 0.1 * k), (s * x, y, z), STEEL)]
    return out


def rub(h, u0, u1, y, r, material, n=14, out=0.01):
    """A rubbing strake along each side, y under the deck's edge."""
    n = n if full() else 5
    return [pipe(h.edge(u0, u1, n, -y, out, s), r, material, 5) for s in SIDES]


def side_rails(h, u0, u1, n, high, inset=0.08, up=0.03, r=0.018, mid=1):
    out = []
    for s in SIDES:
        if full():
            out += rail(h.edge(u0, u1, n, up, -inset, s), high, STEEL, 1, r, mid)
        else:
            out.append(pipe(h.edge(u0, u1, 3, up + high, -inset, s), r * 1.5, STEEL))
    return out


def pulpit(h, u0, high, n=6, inset=0.1, r=0.018):
    """A bow rail: from `u0` forward up one side, round the stem and back down the other."""
    n = n if full() else 3
    a = h.edge(u0, 0.985, n, 0.03, -inset, 1)
    return rail(a + [(0, a[-1][1], a[-1][2] + 0.05)] + [(-x, y, z) for x, y, z in reversed(a)], high, STEEL, 1, r)


def small(*parts):
    """Things only the full model has."""
    return [p() for p in parts] if full() else []


def outboard(z, y, k=1.0, x=0.0, cowl=BLACK):
    """An outboard motor: its cowl, leg, skeg and screw."""
    out = [
        cabin([(y, z - 0.36 * k, z + 0.24 * k, 0.17 * k, 0.17 * k, 0.1 * k, 0.1 * k), (y + 0.3 * k, z - 0.46 * k, z + 0.26 * k, 0.21 * k, 0.21 * k, 0.12 * k, 0.12 * k), (y + 0.55 * k, z - 0.44 * k, z + 0.18 * k, 0.19 * k, 0.17 * k, 0.12 * k, 0.1 * k), (y + 0.63 * k, z - 0.34 * k, z + 0.06 * k, 0.12 * k, 0.1 * k, 0.08 * k, 0.06 * k)], [cowl, cowl, cowl], 2, 1, 1),
        block((0.16 * k, 0.95 * k, 0.26 * k), (0, y - 0.92 * k, z - 0.06 * k), GREY, 0.05 * k),
    ]
    if full():
        out += [
            block((0.36 * k, 0.03 * k, 0.5 * k), (0, y - 0.62 * k, z - 0.12 * k), GREY, 0.08 * k),
            pipe([(0, y - 0.86 * k, z - 0.42 * k), (0, y - 0.86 * k, z + 0.2 * k)], 0.08 * k, GREY, 8),
            block((0.03 * k, 0.3 * k, 0.22 * k), (0, y - 1.15 * k, z - 0.1 * k), GREY),
            block((0.3 * k, 0.24 * k, 0.12 * k), (0, y - 0.2 * k, z + 0.24 * k), DARK, 0.03 * k),
            block((0.4 * k, 0.03 * k, 0.4 * k), (0, y + 0.18 * k, z - 0.1 * k), STEEL, 0.1 * k),
        ]
    return moved(out, x)


def seat(x, y, z, k=1.0, material=CUSHION):
    out = [
        cabin([(y, z - 0.24 * k, z + 0.26 * k, 0.24 * k, 0.24 * k, 0.05, 0.1), (y + 0.13 * k, z - 0.25 * k, z + 0.28 * k, 0.26 * k, 0.26 * k, 0.06, 0.1), (y + 0.16 * k, z - 0.2 * k, z + 0.22 * k, 0.2 * k, 0.2 * k, 0.06, 0.08)], [material, material], 1, 1, 1),
        cabin([(y + 0.12 * k, z - 0.3 * k, z - 0.15 * k, 0.25 * k, 0.25 * k, 0.05, 0.05), (y + 0.55 * k, z - 0.42 * k, z - 0.29 * k, 0.24 * k, 0.24 * k, 0.05, 0.05), (y + 0.66 * k, z - 0.42 * k, z - 0.34 * k, 0.16 * k, 0.16 * k, 0.03, 0.03)], [material, material], 1, 1, 1),
    ]
    if full():
        out.append(drum(0.07 * k, 0.3 * k, (0, y - 0.13 * k, z), STEEL, "Y", 8))
        out.append(cabin([(y + 0.2 * k, z - 0.17 * k, z - 0.13 * k, 0.16 * k, 0.16 * k, 0.03, 0.03), (y + 0.52 * k, z - 0.29 * k, z - 0.25 * k, 0.15 * k, 0.15 * k, 0.03, 0.03)], [CUSHION_DARK], 1, 1, 1))
    return moved(out, x)


def wheel(x, y, z, r=0.17):
    if not full():
        return []
    # (Leaning toward whoever steers: a tilted ring is a flat one raised at the front.)
    pts = [(x + math.cos(a) * r, y + math.sin(a) * r * 0.85, z + math.sin(a) * r * 0.5) for a in [2 * math.pi * k / 16 for k in range(16)]]
    return [pipe(pts, 0.018, BLACK, 5, closed=True)] + [pipe([(x, y, z), pts[k]], 0.012, STEEL, 4) for k in (0, 5, 11)] + [pipe([(x, y, z), (x, y - 0.06, z + 0.14)], 0.025, BLACK, 5)]


def radar(x, y, z, r=0.3):
    return [drum(r, 0.18 * r / 0.3, (x, y + 0.12 * r / 0.3, z), WHITE, "Y", 14)]


def buoy(x, y, z, axis="X", r=0.32):
    return [ring(r, 0.075, (x, y, z), ORANGE, axis, 14)] if full() else []


def fend(h, us, s, r=0.13, l=0.6):
    """Fenders hung over a side."""
    out = []
    if full():
        for u in us:
            x, y, z = h.at(u, h.sheer(u) * 0.55, r)
            out += [ball(r, (s * x, y, z), WHITE, (1, l / r / 2, 1), 10, 6), pipe([(s * x, y + l / 2, z), (s * (h.half(u, h.sheer(u)) - 0.05), h.sheer(u) + 0.03, z)], 0.012, ROPE, 3)]
    return out


def deck_only(material, lip=0.05, high=0.0, camber=0.04, top=TOP):
    """What's inside a decked hull's edge: its gunwale (or a bulwark `high`), then the deck."""
    def inner(u, w, s):
        return [(w - lip, s + 0.015, top), (w - lip * 1.2, s - high, top), (w * 0.5, s - high + camber * 0.8, material), (0, s - high + camber, material)]
    return inner


def finish(name, parts, L, B, lights):
    o = join([p for p in parts if p is not None], name)
    o["length"], o["beam"] = L, B
    o["lights"] = json.dumps({k: [round(c, 2) for c in v] if k != "windows" else [[round(c, 2) for c in w] for w in v] for k, v in lights.items()})
    return o


# --- small boats ----------------------------------------------------------------------------------

def runabout():
    """A 6.2 m bowrider: a cockpit with two bucket seats and a sun lounge, a wraparound screen, seats
    in the bow, a tow arch and one big outboard."""
    L, B = 6.2, 2.4
    h = Hull(L, B, (0.78, 0.8, 1.02), 0.42, plan=(0.42, 0.9, 2.5), water=(0.36, 0.95, 1.75, 0.86), stem=(0.13, 0.12), transom=-0.02, v=True, keel=0.45, flare=0.75)
    floor = 0.24

    def inner(u, w, s):
        if 0.1 < u < 0.62:
            return [(w - 0.05, s + 0.03, TOP), (w - 0.2, s + 0.03, TOP), (w - 0.24, s - 0.04, CUSHION), (w - 0.27, floor, WHITE), (0, floor, TEAK)]
        if 0.68 < u < 0.88:
            return [(w - 0.05, s + 0.03, TOP), (w - 0.2, s + 0.03, TOP), (w - 0.24, s - 0.04, CUSHION), (w - 0.28, 0.42, WHITE), (0, 0.42, TEAK)]
        return [(w - 0.05, s + 0.03, TOP), (w - 0.2, s + 0.04, TOP), (w * 0.6, s + 0.07, TOP), (w * 0.3, s + 0.085, TOP), (0, s + 0.09, TOP)]

    p = [h.build({"hull": HULL, "band": BAND, "boot": BOOT, "bottom": BOOT}, inner, (0.1, 0.62, 0.68, 0.88), stations=34, band=0.3, boot=0.09)]
    p += rub(h, 0, 0.995, 0.03, 0.028, BLACK, 26)
    # The console across the front of the cockpit, with the way through to the bow between its halves.
    z0 = h.z(0.62, 0.8)
    for s in SIDES:
        c = cabin([(floor, z0 - 0.32, z0 + 0.05, 0.36, 0.36, 0.05, 0.05), (0.78, z0 - 0.36, z0 + 0.05, 0.38, 0.38, 0.05, 0.05), (0.95, z0 - 0.14, z0 + 0.1, 0.38, 0.38, 0.05, 0.05)], [WHITE, CUSHION_DARK], 1, 1, 1, roof=TOP)
        p += moved([c], s * 0.56)
    # The screen: raked, wrapped round to the sides, in a bright frame.
    def screen(t, up):
        a = (t - 0.5) * 2
        x = a * (0.97 - 0.1 * up)
        back = 0.75 * abs(a) ** 3.2
        return (x, h.sheer(0.6) + 0.06 + up * 0.46 * (1 - 0.45 * abs(a) ** 4), z0 + 0.38 - back - up * 0.42)
    n = 14 if full() else 6
    p.append(sheet([[screen(i / n, 0) for i in range(n + 1)], [screen(i / n, 1) for i in range(n + 1)]], SCREEN, 0.015))
    p.append(pipe([screen(i / n, 1) for i in range(n + 1)], 0.018, STEEL, 5))
    if full():
        p.append(pipe([screen(i / n, 0) for i in range(n + 1)], 0.016, BLACK, 4))
        p += [pipe([screen(t, 0), screen(t, 1)], 0.014, STEEL, 4) for t in (0.0, 0.2, 0.41, 0.59, 0.8, 1.0)]
    # Seats: two buckets, the lounge across the stern with its sunpad, the bow's V of cushions.
    p += seat(0.55, 0.52, z0 - 0.95) + seat(-0.55, 0.52, z0 - 0.95)
    zb = h.z(0.1, 0.5)
    p += [block((1.7, 0.34, 0.5), (0, floor, zb + 0.42), WHITE, 0.05), block((1.66, 0.12, 0.52), (0, floor + 0.34, zb + 0.43), CUSHION, 0.08, 0.03),
          cabin([(floor + 0.4, zb + 0.05, zb + 0.22, 0.83, 0.83, 0.04, 0.04), (0.92, zb - 0.02, zb + 0.1, 0.82, 0.82, 0.04, 0.04)], [CUSHION], 1, 1, 1)]
    p += small(lambda: block((1.5, 0.07, 0.5), (0, 0.87, zb - 0.2), CUSHION, 0.08, 0.03), lambda: block((0.02, 0.09, 0.5), (0.25, 0.862, zb - 0.2), CUSHION_DARK), lambda: block((0.02, 0.09, 0.5), (-0.25, 0.862, zb - 0.2), CUSHION_DARK))
    for s in SIDES:
        a, b = h.z(0.7, 0.8), h.z(0.86, 0.8)
        q = cabin([(0.42, a, b, 0.2, 0.13, 0.03, 0.03), (0.66, a, b, 0.22, 0.14, 0.05, 0.05), (0.72, a + 0.03, b - 0.03, 0.18, 0.1, 0.05, 0.05)], [WHITE, CUSHION], 1, 1, 1)
        p += h.fit(moved([q], s * 0.5), 0.24)
    p += wheel(-0.55, 0.92, z0 - 0.42)
    # The tow arch over the cockpit, a tee of lights on it.
    za = h.z(0.5, 0.9)
    for dz in (0.0, 0.32) if full() else (0.1,):
        arch = [(1.08, 0.82, za - 0.25 + dz * 1.6), (1.05, 1.5, za - 0.05 + dz), (0.86, 1.98, za - 0.12 + dz * 0.7), (0.4, 2.08, za - 0.16 + dz * 0.6)]
        p.append(pipe(arch + [(-x, y, z) for x, y, z in reversed(arch)], 0.028, BLACK, 6))
    p += small(lambda: pipe([(0.95, 1.75, za - 0.1), (0.95, 1.75, za + 0.2)], 0.02, BLACK), lambda: pipe([(-0.95, 1.75, za - 0.1), (-0.95, 1.75, za + 0.2)], 0.02, BLACK), lambda: ball(0.06, (0, 2.16, za - 0.06), WHITE))
    # The swim platform either side of the motor, the bow's short rails, cleats, lights.
    p += [block((0.7, 0.06, 0.45), (s * 0.68, 0.3, -L / 2 - 0.14), TEAK, 0.08) for s in SIDES]
    if full():
        for s in SIDES:
            p += rail(h.edge(0.72, 0.95, 5, 0.04, -0.12, s), 0.2, STEEL, 2, 0.014, 0)
        p += [block((0.12, 0.05, 0.12), (0, 1.11, h.z(0.96, 1)), STEEL, 0.03), pipe([(0.35, 0.3, -L / 2 - 0.36), (0.35, -0.3, -L / 2 - 0.36)], 0.014, STEEL), pipe([(0.62, 0.3, -L / 2 - 0.36), (0.62, -0.3, -L / 2 - 0.36)], 0.014, STEEL)]
    p += lamps(0.09, 1.1, h.z(0.955, 1), 0.55) + cleats(h, (0.06, 0.5, 0.9), 0.7)
    p += outboard(-L / 2 - 0.3, 0.72, 1.05)
    return finish("runabout", p, L, B, {"mast": [0, 2.2, za], "port": [0.13, 1.14, h.z(0.97, 1)], "stern": [0, 0.9, -L / 2], "windows": []})


def rib():
    """A rigid inflatable: fat grey tubes round a V hull, a steering console, a jockey seat, an A-frame."""
    L, B = 6.6, 2.5
    h = Hull(L, B - 0.5, (0.5, 0.5, 0.85), 0.42, plan=(0.45, 0.95, 2.6), water=(0.4, 0.95, 1.8, 0.85), stem=(0.14, 0.1), v=True, keel=0.45)
    p = [h.build({"hull": HULL, "band": HULL, "boot": BOOT, "bottom": BOOT}, deck_only(NONSKID, 0.03, 0.08, 0.02), stations=20, band=0.2, boot=0.08)]
    n = 26 if full() else 9
    port = h.edge(0.0, 0.97, n, 0.1, 0.05)
    tubes = [(port[0][0], port[0][1], port[0][2] - 0.45)] + port + [(0, port[-1][1] + 0.02, port[-1][2] + 0.12)] + [(-x, y, z) for x, y, z in reversed(port)] + [(-port[0][0], port[0][1], port[0][2] - 0.45)]
    p.append(pipe(tubes, 0.25, TUBE, 12))
    if full():
        for s in SIDES:
            p.append(pipe([(s * (x + 0.245), y, z) for x, y, z in port[1:-4]], 0.03, BAND, 5))
            p += [pipe([(s * (x + 0.05), y + 0.25, z - 0.18), (s * (x + 0.07), y + 0.31, z), (s * (x + 0.05), y + 0.25, z + 0.18)], 0.016, BLACK, 4) for x, y, z in port[4:20:4]]
        for k in (4, 11, 18):
            for s in SIDES:
                x, y, z = port[k]
                p.append(ring(0.253, 0.012, (s * x, y, z), BAND, "Z", 14, 4))
    p += [cabin([(0.42, 0.1, 0.75, 0.36, 0.3, 0.06, 0.14), (1.15, 0.18, 0.68, 0.36, 0.28, 0.06, 0.12), (1.32, 0.32, 0.6, 0.32, 0.24, 0.05, 0.1)], [WHITE, WHITE], 1, 1, 1, roof=DARK),
          sheet([[(-0.32, 1.28, 0.44), (-0.18, 1.3, 0.62), (0.18, 1.3, 0.62), (0.32, 1.28, 0.44)], [(-0.28, 1.72, 0.3), (-0.16, 1.74, 0.45), (0.16, 1.74, 0.45), (0.28, 1.72, 0.3)]], SCREEN)]
    p += [cabin([(0.42, -0.95, 0.0 - 0.15, 0.2, 0.2, 0.05, 0.05), (0.95, -0.95, -0.2, 0.2, 0.18, 0.06, 0.06), (1.08, -0.9, -0.26, 0.15, 0.13, 0.06, 0.06)], [WHITE, CUSHION_DARK], 1, 1, 1),
          cabin([(1.0, -1.05, -0.92, 0.2, 0.2, 0.04, 0.04), (1.45, -1.12, -1.03, 0.18, 0.18, 0.04, 0.04)], [CUSHION_DARK], 1, 1, 1), block((1.3, 0.45, 0.5), (0, 0.42, -2.1), WHITE, 0.06), block((1.26, 0.1, 0.5), (0, 0.87, -2.1), CUSHION_DARK, 0.08, 0.03)]
    p += wheel(0, 1.24, 0.12, 0.16)
    a = [(0.95, 0.75, -2.75), (0.85, 1.9, -2.95), (0.6, 2.1, -2.98)]
    p.append(pipe(a + [(-x, y, z) for x, y, z in reversed(a)], 0.03, STEEL, 6))
    p += small(lambda: ball(0.06, (0, 2.2, -2.98), WHITE), lambda: pipe([(0.4, 2.1, -2.98), (0.4, 3.1, -3.05)], 0.008, WHITE, 3), lambda: block((1.0, 0.18, 0.5), (0, 0.5, 1.75), CUSHION_DARK, 0.1, 0.04))
    p += outboard(-L / 2 - 0.28, 0.68, 0.95, 0.27) + outboard(-L / 2 - 0.28, 0.68, 0.95, -0.27)
    return finish("rib", p, L, B, {"mast": [0, 2.2, -2.98], "port": [0.4, 1.0, 2.6], "stern": [0, 0.8, -L / 2], "windows": []})


def pleasure():
    """An 11 m flybridge cruiser: a long raked cabin of dark glass, a flybridge with its own screen
    and arch, an open cockpit and a bathing platform."""
    L, B = 11.0, 3.7
    h = Hull(L, B, (1.12, 1.2, 1.75), 0.75, plan=(0.45, 0.92, 2.7), water=(0.4, 0.94, 1.8, 0.84), stem=(0.14, 0.09), v=True, keel=0.5, flare=0.8)
    floor = 0.72

    def inner(u, w, s):
        if 0.035 < u < 0.27:
            return [(w - 0.06, s + 0.04, TOP), (w - 0.24, s + 0.04, TOP), (w - 0.28, floor, WHITE), (0, floor, TEAK)]
        return [(w - 0.06, s + 0.04, TOP), (w - 0.12, s + 0.01, TOP), (w * 0.5, s + 0.06, NONSKID), (0, s + 0.1, NONSKID)]

    p = [h.build({"hull": HULL, "band": BAND, "boot": BOOT, "bottom": FOUL_BLUE}, inner, (0.035, 0.27), stations=34, band=0.2, boot=0.13)]
    p += rub(h, 0, 0.995, 0.05, 0.035, STEEL, 24)
    # The saloon: low coachroof forward, the raked screen, the flybridge deck overhanging the cockpit.
    d = 1.2
    p += [
        cabin([(d, 0.5, 4.1, 1.28, 0.62, 0.1, 0.35, 0.12), (d + 0.42, 0.5, 3.6, 1.16, 0.5, 0.1, 0.3, 0.1), (d + 0.5, 0.5, 3.3, 1.02, 0.38, 0.1, 0.2, 0.08)], [TOP, TOP], 3, 3, 1),
        cabin([(d - 0.5, -2.55, 2.15, 1.42, 1.3, 0.08, 0.3, 0.3), (d + 0.35, -2.55, 2.0, 1.4, 1.26, 0.08, 0.3, 0.3), (d + 1.12, -2.55, 0.75, 1.32, 1.1, 0.08, 0.25, 0.2), (d + 1.2, -2.55, 0.62, 1.31, 1.08, 0.08, 0.25, 0.2)], [TOP, (GLASS, TOP, "side front back"), TOP], 4, 3, 2, 0.045, 0.015),
        cabin([(d + 1.18, -3.9, 0.75, 1.5, 1.2, 0.2, 0.35, 0.2), (d + 1.3, -3.95, 0.85, 1.55, 1.25, 0.2, 0.38, 0.2), (d + 1.32, -3.9, 0.8, 1.5, 1.2, 0.2, 0.35, 0.2)], [TOP, TOP], 3, 3, 1, roof=NONSKID),
        cabin([(d + 1.3, -1.6, 0.72, 1.42, 1.15, 0.1, 0.35, 0.2), (d + 1.78, -1.6, 0.4, 1.4, 1.1, 0.1, 0.35, 0.18), (d + 1.8, -1.55, 0.34, 1.33, 1.03, 0.1, 0.32, 0.16), (d + 1.4, -1.55, 0.3, 1.3, 1.0, 0.1, 0.3, 0.16)], [TOP, TOP, WHITE], 3, 3, 1, roof=NONSKID),
    ]
    y = d + 1.78
    n = 10 if full() else 4
    arc = [((t - 0.5) * 2) for t in [i / n for i in range(n + 1)]]
    p.append(sheet([[(1.12 * a, y, 0.42 + 0.12 - 0.9 * abs(a) ** 3) for a in arc], [(1.04 * a, y + 0.36, 0.15 + 0.12 - 0.85 * abs(a) ** 3) for a in arc]], SCREEN, 0.015))
    p.append(pipe([(1.04 * a, y + 0.36, 0.27 - 0.85 * abs(a) ** 3) for a in arc], 0.016, STEEL, 4))
    p += seat(-0.5, y - 0.12, -0.75, 0.9) + seat(0.2, y - 0.12, -0.75, 0.9)
    p += [block((2.0, 0.34, 0.5), (0, d + 1.32, -2.1), CUSHION, 0.1, 0.04), block((0.9, 0.3, 0.3), (-0.4, y - 0.4, -0.05), WHITE, 0.06)]
    p += wheel(-0.5, y + 0.02, -0.28, 0.17)
    # The radar arch, raked back over the flybridge, its dome, aerials.
    for s in SIDES:
        p.append(cabin([(d + 1.3, -3.2, -2.5, 0.05, 0.05, 0.02, 0.02), (d + 2.5, -3.65, -3.2, 0.05, 0.05, 0.02, 0.02)], [TOP], 1, 1, 1))
        moved([p[-1]], s * 1.4)
    p.append(cabin([(d + 2.45, -3.7, -3.15, 1.46, 1.46, 0.1, 0.1), (d + 2.56, -3.68, -3.2, 1.42, 1.42, 0.1, 0.1)], [TOP], 1, 1, 1))
    p += radar(0, d + 2.56, -3.42, 0.3)
    p += small(lambda: pipe([(0.9, d + 2.55, -3.4), (0.98, d + 4.6, -3.7)], 0.014, WHITE, 4, 0.006), lambda: pipe([(-0.9, d + 2.55, -3.4), (-0.98, d + 4.2, -3.7)], 0.014, WHITE, 4, 0.006), lambda: ball(0.17, (-0.75, d + 2.7, -3.42), WHITE))
    # Rails, cockpit seats, hatches, portlights in the topsides, platform, anchor.
    p += pulpit(h, 0.52, 0.62, 9, 0.12)
    if full():
        rear = [(1.42, d + 1.32, z) for z in (-1.65, -2.4, -3.1, -3.75)]
        back = rear + [(0.5, d + 1.32, -3.82), (-0.5, d + 1.32, -3.82)] + [(-x, y0, z) for x, y0, z in reversed(rear)]
        p += rail(back, 0.6, STEEL, 1, 0.016)
        for s in SIDES:
            for u in (0.6, 0.67, 0.74):
                a, b = h.at(u - 0.018, 0.98, 0.012), h.at(u + 0.018, 1.02, 0.012)
                c, e = h.at(u + 0.018, 1.16, 0.012), h.at(u - 0.018, 1.12, 0.012)
                p.append(sheet([[(s * a[0], a[1], a[2]), (s * b[0], b[1], b[2])], [(s * e[0], e[1], e[2]), (s * c[0], c[1], c[2])]], GLASS, 0.015))
            # Steps up to the side deck, and the flybridge ladder's stringers.
            p.append(pipe([(s * 1.05 if s > 0 else 0.62, floor, -3.2), (s * 1.05 if s > 0 else 0.62, d + 1.3, -2.75)], 0.025, STEEL))
        p += [block((0.44, 0.03, 0.12), (0.835, floor + 0.3 * k, -3.2 + 0.075 * k * 1.0), TEAK_DARK) for k in range(1, 6)]
        p += [block((0.5, 0.05, 0.5), (0, d + 0.49, 2.3), GLASS, 0.05), block((0.24, 0.14, 0.3), (0, 1.83, h.z(0.955, 1.7)), STEEL, 0.05), pipe([(0, 1.86, h.z(0.97, 1.7)), (0, 1.8, h.z(1, 1.75) + 0.16)], 0.04, STEEL), block((0.34, 0.1, 0.1), (0, 1.66, h.z(1, 1.75) + 0.1), STEEL)]
        p += [pipe([(s * 0.3, 0.42, -L / 2 - 0.62), (s * 0.3, 1.0, -L / 2 - 0.62)], 0.016, STEEL) for s in SIDES]
    p += [block((2.6, 0.42, 0.55), (0, floor, h.z(0.06, 1)), CUSHION, 0.08, 0.05), block((3.0, 0.08, 0.75), (0, 0.36, -L / 2 - 0.36), TEAK, 0.18)]
    p += lamps(1.3, d + 0.9, 1.0) + cleats(h, (0.03, 0.45, 0.88)) + fend(h, (0.2, 0.42, 0.62), 1) + buoy(-1.45, d + 1.75, -2.6)
    return finish("pleasure", p, L, B, {"mast": [0, d + 2.9, -3.4], "port": [1.35, d + 0.95, 1.0], "stern": [0, 1.1, -L / 2], "windows": [[s * 1.4, d + 0.7, z] for s in SIDES for z in (-1.5, 0.5)]})


def yacht():
    """A 26 m motor yacht: three decks of raked dark glass, a hardtop, a sun deck and a tender."""
    L, B = 26.0, 6.4
    h = Hull(L, B, (2.0, 2.3, 3.4), 1.6, plan=(0.45, 0.92, 2.6), water=(0.4, 0.92, 1.7, 0.86), stem=(0.13, 0.07), v=True, keel=0.55, flare=0.85)
    floor = 1.55

    def inner(u, w, s):
        if 0.05 < u < 0.24:
            return [(w - 0.08, s + 0.05, TOP), (w - 0.3, s + 0.05, TEAK_DARK), (w - 0.34, floor, WHITE), (0, floor, TEAK)]
        return [(w - 0.08, s + 0.05, TOP), (w - 0.14, s - 0.1, TOP), (w * 0.5, s - 0.06, TEAK), (0, s, TEAK)]

    p = [h.build({"hull": HULL, "band": BAND, "boot": BOOT, "bottom": FOUL_BLUE}, inner, (0.05, 0.24), stations=36, band=0.12, boot=0.22)]
    d = 2.2
    glass = lambda where="side front": (GLASS, TOP, where)  # noqa: E731
    p += [
        cabin([(d, -6.7, 6.6, 2.55, 1.7, 0.1, 0.7, 0.5), (d + 0.6, -6.7, 6.1, 2.5, 1.62, 0.1, 0.7, 0.5), (d + 1.75, -6.7, 4.0, 2.42, 1.5, 0.1, 0.6, 0.45), (d + 2.05, -6.7, 3.4, 2.4, 1.45, 0.1, 0.6, 0.4)], [TOP, glass("side front back"), TOP], 9, 5, 3, 0.06, 0.03),
        cabin([(d + 2.0, -10.2, 4.0, 2.95, 1.7, 0.5, 0.8, 0.45), (d + 2.22, -10.4, 4.3, 3.02, 1.75, 0.5, 0.8, 0.5), (d + 2.26, -10.3, 4.2, 2.95, 1.7, 0.5, 0.8, 0.45)], [TOP, TOP], 4, 4, 1, roof=TEAK),
        cabin([(d + 2.2, -4.6, 3.1, 2.1, 1.5, 0.1, 0.6, 0.35), (d + 2.75, -4.6, 2.7, 2.06, 1.42, 0.1, 0.6, 0.35), (d + 3.8, -4.6, 0.95, 1.95, 1.25, 0.1, 0.5, 0.3), (d + 4.05, -4.6, 0.6, 1.93, 1.2, 0.1, 0.5, 0.3)], [TOP, glass("side front back"), TOP], 6, 5, 2, 0.06, 0.03),
        cabin([(d + 4.0, -7.6, 1.0, 2.3, 1.4, 0.4, 0.6, 0.3), (d + 4.2, -7.8, 1.2, 2.36, 1.45, 0.4, 0.6, 0.3), (d + 4.24, -7.7, 1.1, 2.3, 1.4, 0.4, 0.6, 0.3)], [TOP, TOP], 4, 4, 1, roof=NONSKID),
        cabin([(d + 6.1, -5.6, -1.0, 1.7, 1.3, 0.4, 0.5, 0.2), (d + 6.22, -5.7, -0.9, 1.75, 1.35, 0.4, 0.5, 0.2)], [TOP], 3, 3, 1),
    ]
    for s in SIDES:
        for za, zb in ((-5.0, -5.4), (-1.8, -2.4)):
            q = cabin([(d + 4.2, za - 0.35, za + 0.35, 0.07, 0.07, 0.03, 0.03), (d + 6.12, zb - 0.25, zb + 0.25, 0.07, 0.07, 0.03, 0.03)], [TOP], 1, 1, 1)
            p += moved([q], s * 1.45)
    if full():
        for s in SIDES:
            for u in (0.36, 0.43, 0.5, 0.57, 0.64, 0.71):
                a, b, c, e = h.at(u - 0.022, 1.35, 0.015), h.at(u + 0.022, 1.38, 0.015), h.at(u + 0.022, 1.72, 0.015), h.at(u - 0.022, 1.69, 0.015)
                p.append(sheet([[(s * q[0], q[1], q[2]) for q in (a, b)], [(s * q[0], q[1], q[2]) for q in (e, c)]], GLASS, 0.02))
        for y, x, z0, z1 in ((d + 2.26, 2.86, -10.0, -4.4), (d + 4.24, 2.2, -7.5, -5.6)):
            line = [(x, y, mix(z1, z0, t / 4)) for t in range(5)]
            p += rail(line + [(x * 0.35, y, z0 - 0.2), (-x * 0.35, y, z0 - 0.2)] + [(-a, b, c) for a, b, c in reversed(line)], 0.85, STEEL, 1, 0.022)
        p += [block((0.7, 0.4, 1.9), (s * 0.95, d + 2.26, -8.6), CUSHION, 0.15, 0.06) for s in SIDES] + [block((3.0, 0.4, 0.8), (0, d + 4.24, -4.4), CUSHION, 0.2, 0.06), block((1.7, 0.45, 2.2), (0, 2.45, 7.6), CUSHION, 0.3, 0.08)]
        p += [pipe([(s * 0.7, d + 6.2, -4.4), (s * 0.75, d + 9.4, -4.9)], 0.025, WHITE, 4, 0.01) for s in SIDES]
    p += pulpit(h, 0.5, 0.75, 12, 0.14, 0.022)
    p += [ball(0.45, (s * 0.95, d + 6.7, -4.0), WHITE) for s in SIDES] + radar(0, d + 6.6, -2.9, 0.5) + [block((0.25, 0.45, 0.5), (0, d + 6.2, -2.9), TOP, 0.08)]
    p += [block((4.6, 0.5, 0.9), (0, floor, h.z(0.075, 2)), CUSHION, 0.15, 0.06), block((5.2, 0.14, 1.7), (0, 0.6, -L / 2 - 0.75), TEAK, 0.4), block((1.4, 0.08, 0.9), (0, floor + 0.6, -8.6), TEAK_DARK, 0.2), drum(0.08, 0.6, (0, floor + 0.3, -8.6), STEEL, "Y", 8)]
    p += lamps(2.1, d + 3.4, 1.0) + cleats(h, (0.02, 0.3, 0.7, 0.92), 1.7) + fend(h, (0.25, 0.4, 0.55), 1, 0.2, 1.0)
    return finish("yacht", p, L, B, {"mast": [0, d + 7, -2.9], "port": [2.2, d + 3.4, 1.0], "stern": [0, 2.2, -L / 2], "windows": [[s * 2.5, d + 1.2, z] for s in SIDES for z in (-4.5, -1, 2)]})


def yawl(up):
    """A 12 m cruising sloop, its sails stowed (as in a marina) or set."""
    L, B = 12.0, 3.8
    h = Hull(L, B, (1.0, 1.02, 1.32), 0.65, plan=(0.42, 0.76, 2.0), water=(0.42, 0.5, 1.55, 0.84), stem=(0.07, 0.22), transom=0.045, keel=0.35, flare=0.6)
    floor = 0.5

    def inner(u, w, s):
        if 0.05 < u < 0.3:
            seat_ = s - 0.12
            return [(w - 0.05, s + 0.05, TEAK_DARK), (w - 0.09, s, TEAK_DARK), (w * 0.72, s + 0.02, TEAK), (w * 0.66, s + 0.2, TOP), (w * 0.6, s + 0.2, TOP), (w * 0.56, seat_, WHITE), (w * 0.3, seat_, TEAK), (w * 0.28, floor, WHITE), (0, floor, TEAK)]
        return [(w - 0.05, s + 0.05, TEAK_DARK), (w - 0.09, s, TEAK_DARK), (w * 0.72, s + 0.02, TEAK), (w * 0.66, s + 0.022, TEAK), (w * 0.6, s + 0.024, TEAK), (w * 0.5, s + 0.03, TEAK), (w * 0.3, s + 0.04, TEAK), (w * 0.2, s + 0.045, TEAK), (0, s + 0.05, TEAK)]

    p = [h.build({"hull": HULL, "band": BAND, "boot": BAND, "bottom": FOUL_BLUE}, inner, (0.05, 0.3), stations=36, band=0.14, boot=0.1, sides=4)]
    d = 1.05
    p += [
        cabin([(d - 0.05, -2.35, 2.9, 1.22, 0.62, 0.08, 0.4, 0.2), (d + 0.1, -2.35, 2.8, 1.18, 0.56, 0.08, 0.38, 0.2), (d + 0.3, -2.35, 2.45, 1.1, 0.5, 0.08, 0.35, 0.18), (d + 0.4, -2.35, 2.15, 0.98, 0.4, 0.08, 0.3, 0.15), (d + 0.46, -2.3, 1.7, 0.6, 0.2, 0.08, 0.2, 0.1)], [TOP, (GLASS, TOP, "side"), TOP, TOP], 5, 3, 1, 0.045, 0.012),
        # The spray hood over the companionway.
        cabin([(d + 0.4, -2.75, -1.75, 0.95, 0.88, 0.1, 0.2, 0.05), (d + 0.72, -2.8, -1.95, 0.88, 0.78, 0.1, 0.2, 0.05), (d + 0.9, -2.8, -2.2, 0.7, 0.6, 0.1, 0.2, 0.05)], [(SCREEN, COVER, "front"), COVER], 1, 3, 1, 0.05, 0.005),
    ]
    # The fin keel, its bulb, the rudder.
    p += [cabin([(-2.1, -0.75, 0.55, 0.06, 0.06, 0.02, 0.05), (-0.5, -0.8, 1.05, 0.11, 0.11, 0.02, 0.09)], [FOUL_BLUE], 1, 1, 1), ball(0.2, (0, -2.1, -0.1), FOUL_BLUE, (0.9, 0.8, 4.4)), cabin([(-1.5, -5.15, -4.75, 0.04, 0.04, 0.02, 0.03), (-0.1, -5.1, -4.5, 0.06, 0.06, 0.02, 0.05)], [FOUL_BLUE], 1, 1, 1)]
    # The mast with its spreaders and rigging, the boom.
    mz, high = 1.0, 16.6
    p += [pipe([(0, d + 0.4, mz), (0, high, mz - 0.18)], 0.085, WHITE, 8, 0.055), pipe([(0, 2.45, mz - 0.1), (0, 2.5, -3.6)], 0.07, WHITE, 7)]
    spreads = [(6.6, 1.15), (11.2, 0.85)]
    wire = 0.012 if full() else 0.02
    for s in SIDES:
        x, y, z = h.at(0.555, None, -0.12)
        if full():
            for sy, sx in spreads:
                p.append(pipe([(0, sy, mz - 0.05), (s * sx, sy + 0.05, mz - 0.25)], 0.03, WHITE, 4, 0.018))
            p.append(pipe([(s * x, y, z - 0.25), (s * 0.85 * 1.35, spreads[0][0], mz - 0.25), (s * 0.85, spreads[1][0], mz - 0.25), (0, high - 0.5, mz - 0.17)], wire, STEEL, 3))
            p.append(pipe([(s * x, y, z - 0.05), (0, spreads[0][0] - 0.2, mz - 0.05)], wire, STEEL, 3))
            p.append(pipe([(s * 0.65, 1.1, -L / 2 + 0.35), (0, 5.2, -4.6)], wire, STEEL, 3))
        else:
            p.append(pipe([(s * x, y, z), (0, high - 0.5, mz - 0.17)], wire, STEEL, 3))
    bow = h.z(0.985, 1.3)
    p.append(pipe([(0, 5.2, -4.6), (0, high, mz - 0.2)], wire, STEEL, 3))
    if up:
        # The main and the genoa, full of a breeze from starboard.
        nu, nv = (10, 7) if full() else (4, 3)

        def cloth(tack, head, clew, belly, roach=0.0):
            rows = []
            for i in range(nu + 1):
                t = i / nu * 0.985
                a = [mix(tack[k], head[k], t) for k in range(3)]
                b = [mix(clew[k], head[k], t) for k in range(3)]
                row = []
                for j in range(nv + 1):
                    q = j / nv
                    x = mix(a[0], b[0], q) + belly * math.sin(math.pi * min(1, q ** 0.7)) * (1 - t) ** 0.6 * (0.5 + t)
                    row.append((x, mix(a[1], b[1], q), mix(a[2], b[2], q) - roach * math.sin(math.pi * t) * q))
                rows.append(row)
            return sheet(rows, SAIL, 0.012)
        p.append(cloth((0, 2.6, mz - 0.12), (0, high - 0.3, mz - 0.25), (0.75, 2.62, -3.45), 0.5, 0.55))
        p.append(cloth((0, 1.75, bow - 0.1), (0, high - 1.3, mz - 0.05), (1.45, 1.95, -0.4), 0.75))
        if full():
            p += [pipe([(1.45, 1.95, -0.4), (1.5, 1.2, -2.6)], 0.012, ROPE, 3)]
    else:
        p.append(ball(0.17, (0, 2.72, -1.35), COVER, (1, 1.25, 13.0), 10, 8))
        p.append(pipe([(0, 1.6, bow - 0.02), (0, high - 0.9, mz - 0.1)], 0.075, SAIL, 6, 0.04))
        if full():
            p.append(pipe([(0.05, 1.6, bow - 0.06), (0.05, 11, mz + 1.62)], 0.06, COVER, 5, 0.035))
    if up:
        p.append(pipe([(0, 1.4, bow), (0, high - 0.9, mz - 0.1)], wire, STEEL, 3))
    # Guard rails, the pulpits, two wheels, winches, hatches, the dinghy's davits' lights.
    p += pulpit(h, 0.86, 0.62, 3, 0.1, 0.017)
    if full():
        p += side_rails(h, 0.12, 0.86, 7, 0.62, 0.1, 0.05, 0.012)
        back = h.edge(0.12, 0.01, 2, 0.05, -0.12)
        p += rail(back + [(0.45, back[-1][1], back[-1][2])], 0.62, STEEL, 1, 0.017) + rail([(-x, y, z) for x, y, z in back] + [(-0.45, back[-1][1], back[-1][2])], 0.62, STEEL, 1, 0.017)
        for s in SIDES:
            p += [ring(0.38, 0.016, (s * 0.72, 1.3, -4.35), STEEL, "Z", 18, 5), block((0.12, 0.75, 0.14), (s * 0.72, floor, -4.25), WHITE, 0.04), drum(0.08, 0.16, (s * 0.98, d + 0.3, -3.3), STEEL, "Y", 8), drum(0.07, 0.14, (s * 0.55, d + 0.5, -1.4), STEEL, "Y", 8)]
            p += [pipe([(s * 0.72 + math.cos(a) * 0.37, 1.3 + math.sin(a) * 0.37, -4.35), (s * 0.72, 1.3, -4.35)], 0.008, STEEL, 3) for a in (0.5, 2.6, 4.7)]
        p += [block((0.55, 0.05, 0.55), (0, 1.32, 3.6), GLASS, 0.06), block((0.5, 0.05, 0.5), (0, d + 0.455, 0.2), GLASS, 0.06), block((0.12, 0.1, 0.5), (0, 1.36, h.z(1, 1.3) - 0.1), STEEL, 0.03), pipe([(0, high, mz - 0.18), (0, high + 0.5, mz - 0.18)], 0.008, STEEL, 3)]
        p += buoy(0.9, 1.45, -5.55, "Z", 0.27)
    p += lamps(0.12, 1.95, bow - 0.35, 0.6) + cleats(h, (0.06, 0.5, 0.93), 0.8) + (fend(h, (0.3, 0.48, 0.64), 1) if not up else [])
    return finish("sailing-up" if up else "sailing", p, L, B, {"mast": [0, high + 0.2, mz], "port": [0.16, 2.0, bow - 0.35], "stern": [0, 1.2, -L / 2], "windows": []})


def sailing():
    return yawl(False)


def sailing_up():
    return yawl(True)


def fishing():
    """A 13 m coastal fishing boat: the house forward, trolling poles, a net drum, a gantry."""
    L, B = 13.0, 4.3
    h = Hull(L, B, (1.35, 1.2, 2.45), 1.3, plan=(0.48, 0.86, 2.5), water=(0.45, 0.72, 1.8, 0.9), stem=(0.09, 0.1), keel=0.55, flare=0.7)
    low = 0.55

    def inner(u, w, s):
        if u < 0.92:
            return [(w - 0.1, s + 0.05, TOP), (w - 0.14, low + (s - 1.2) * 0.4 if u > 0.4 else low, WHITE), (w * 0.4, low + 0.04 + (max(0, s - 1.2) * 0.4 if u > 0.4 else 0), DECK), (0, low + 0.06 + (max(0, s - 1.2) * 0.4 if u > 0.4 else 0), DECK)]
        return [(w - 0.08, s + 0.05, TOP), (w * 0.8, s + 0.05, TOP), (w * 0.4, s + 0.07, WHITE), (0, s + 0.08, WHITE)]

    p = [h.build({"hull": HULL, "band": BAND, "boot": BOOT, "bottom": FOUL}, inner, (0.92,), stations=30, band=0.13, boot=0.16, sides=4)]
    p += rub(h, 0, 0.99, 0.36, 0.05, TOP, 20, 0.02)
    # The house: a trunk forward of it, the wheelhouse with its brow, its windows all round.
    d = 0.95
    p += [
        cabin([(d, 0.2, 4.6, 1.5, 0.9, 0.08, 0.35, 0.1), (d + 1.05, 0.2, 4.4, 1.46, 0.85, 0.08, 0.35, 0.1), (d + 1.12, 0.2, 4.3, 1.4, 0.8, 0.08, 0.3, 0.1)], [TOP, TOP], 3, 3, 1),
        cabin([(d, 0.0, 2.75, 1.52, 1.42, 0.06, 0.2, 0.25), (d + 1.35, 0.0, 2.85, 1.52, 1.42, 0.06, 0.2, 0.25), (d + 2.05, 0.0, 3.05, 1.52, 1.42, 0.06, 0.2, 0.25), (d + 2.25, 0.0, 3.1, 1.52, 1.42, 0.06, 0.2, 0.25)], [TOP, (GLASS, TOP, "side front back"), TOP], 4, 5, 3, 0.07, 0.03),
        cabin([(d + 2.24, -0.25, 3.35, 1.7, 1.55, 0.1, 0.25, 0.25), (d + 2.34, -0.28, 3.4, 1.74, 1.58, 0.1, 0.25, 0.25), (d + 2.4, -0.2, 3.2, 1.6, 1.45, 0.1, 0.25, 0.2)], [TOP, TOP], 2, 4, 1),
    ]
    p += small(lambda: block((0.7, 1.7, 0.05), (-0.7, d - 0.1, -0.03), WOOD, 0.01), lambda: block((1.1, 0.18, 0.7), (0, d + 1.12, 3.75), GLASS, 0.05))
    r = d + 2.4
    # The mast, its cross-trees and lamps; the trolling poles raised in a V; stays.
    top = 9.0
    p += [pipe([(0, r, 0.5), (0, top, 0.35)], 0.09, WHITE, 7, 0.055), pipe([(-0.75, 6.6, 0.4), (0.75, 6.6, 0.4)], 0.035, WHITE, 5), pipe([(0, r + 0.25, 0.4), (0, 4.6, -3.6)], 0.06, WHITE, 6)]
    for s in SIDES:
        p.append(pipe([(s * 1.75, 1.35, 0.1), (s * 3.3, 11.2, -0.7)], 0.06, WOOD, 6, 0.03))
        if full():
            p += [pipe([(s * 0.75, 6.6, 0.4), (s * 2.6, 6.8, -0.35)], 0.01, STEEL, 3), pipe([(0, top - 0.1, 0.35), (s * 1.9, 1.3, -1.6)], 0.01, STEEL, 3), pipe([(s * 3.2, 10.6, -0.65), (s * 1.95, 1.4, -4.6)], 0.008, STEEL, 3)]
            p.append(ball(0.07, (s * 0.6, 6.7, 0.4), WHITE))
    p.append(pipe([(0, top - 0.1, 0.35), (0, 2.6, h.z(0.97, 2.4))], 0.012, STEEL, 3))
    p += radar(0, r + 0.55, 1.6, 0.32) + [drum(0.05, 0.5, (0, r + 0.25, 1.6), WHITE, "Y", 6), drum(0.13, 0.9, (-0.95, r + 0.4, 0.4), DARK, "Y", 10)]
    p += small(lambda: pipe([(0.9, r, 0.4), (0.95, r + 2.8, 0.3)], 0.014, WHITE, 4, 0.006), lambda: pipe([(-0.6, r, 2.2), (-0.6, r + 0.25, 2.2)], 0.05, WHITE, 6), lambda: block((0.3, 0.2, 0.16), (-0.6, r + 0.25, 2.2), STEEL, 0.04), lambda: ball(0.13, (0.9, r + 0.13, 2.0), ORANGE), lambda: block((0.7, 0.38, 1.0), (0.75, r, 1.1), WHITE, 0.18, 0.1))
    # The working deck: a hatch, the net drum on its stand with the net wound on, the stern gantry.
    p += [block((1.5, 0.4, 1.4), (0, low, -1.7), WHITE, 0.05), block((1.6, 0.08, 1.5), (0, low + 0.4, -1.7), GREY, 0.05), drum(0.62, 1.5, (0, 1.55, -4.35), NET, "X", 16)]
    p += [drum(0.8, 0.07, (s * 0.8, 1.55, -4.35), STEEL, "X", 18) for s in SIDES]
    for s in SIDES:
        p += [block((0.12, 1.0, 0.5), (s * 0.95, low, -4.35), GREY), pipe([(s * 1.7, 1.3, -5.7), (s * 1.45, 3.4, -5.85)], 0.07, STEEL, 6)]
    p.append(pipe([(1.45, 3.4, -5.85), (-1.45, 3.4, -5.85)], 0.07, STEEL, 6))
    if full():
        random.seed(3)
        p += [ball(0.15, (0.5 + 0.28 * (k % 3) - 0.25, 1.0 + 0.24 * (k // 3), -3.1 + 0.1 * (k % 2)), ORANGE, segs=10, rings=6) for k in range(6)]
        p += [block((0.6, 0.35, 0.42), (-1.2, low + 0.05 + 0.36 * k, -3.0), [BOXES[1], WHITE, BOXES[1]][k], 0.03) for k in range(3)]
        p += [ring(0.24, 0.05, (-0.2, low + 0.1 + 0.08 * k, -2.95), ROPE, "Y", 12, 5) for k in range(2)]
        for s in SIDES:
            for u in (0.28, 0.45, 0.62):
                x, y, z = h.at(u, 0.55, 0.1)
                p += [ring(0.27, 0.1, (s * x, y, z), RUBBER, "X", 14), pipe([(s * x, y + 0.27, z), (s * (h.half(u, h.sheer(u))), h.sheer(u) + 0.05, z)], 0.012, ROPE, 3)]
        p += [block((0.3, 0.25, 0.4), (0, 2.5, h.z(0.94, 2.4)), STEEL, 0.05), drum(0.14, 0.5, (0, 2.68, h.z(0.94, 2.4)), STEEL, "X", 10)]
    p += pulpit(h, 0.62, 0.6, 7, 0.12, 0.022) + lamps(1.62, d + 2.1, 2.2) + cleats(h, (0.05, 0.4, 0.93)) + buoy(1.56, d + 1.0, 0.5)
    return finish("fishing", p, L, B, {"mast": [0, top, 0.35], "port": [1.7, d + 2.2, 2.2], "stern": [0, 1.6, -L / 2], "windows": [[s * 1.5, d + 1.7, 1.4] for s in SIDES]})


# --- ships ----------------------------------------------------------------------------------------

def funnel(w, l, high, z, y, colour=BAND, stripe=None, x=0.0):
    """A ship's funnel, raked back, its cap dark, with its uptakes."""
    lean = high * 0.18
    a, b = high * 0.55, high * 0.82
    at = lambda t, k=1.0: (y + high * t, z - l / 2 * k - lean * t, z + l / 2 * k - lean * t, w / 2 * k, w / 2 * 0.8 * k, w * 0.28, w * 0.35)  # noqa: E731
    out = [cabin([at(0), at(0.55), at(0.82, 0.98), at(0.95, 0.96), at(1, 0.9)], [colour, stripe or colour, DARK, DARK], 2, 2, 1)]
    if full():
        out += [drum(w * 0.09, high * 0.2, (s * w * 0.18, y + high * 1.05, z - lean + d * l * 0.18), BLACK, "Y", 8) for s in SIDES for d in SIDES]
    return moved(out, x)


def lifeboat(x, y, z, l=7.0):
    """An enclosed lifeboat under its davits."""
    s = 1 if x > 0 else -1
    k = l / 7
    out = [ball(1, (x, y, z), ORANGE, (1.15 * k, 1.05 * k, l / 2), 10, 6), block((1.5 * k, 0.55 * k, l * 0.42), (x, y + 0.75 * k, z - l * 0.06), ORANGE, 0.3 * k)]
    if full():
        out += [pipe([(x - s * 1.4 * k, y - 0.6 * k, z + d * l * 0.36), (x - s * 1.2 * k, y + 1.9 * k, z + d * l * 0.36), (x, y + 2.0 * k, z + d * l * 0.36), (x, y + 0.8 * k, z + d * l * 0.36)], 0.12 * k, WHITE, 4) for d in SIDES]
    return out


def mast(z, y0, y1, r=0.15, yard=0.0, x=0.0, scanner=True):
    out = [pipe([(x, y0, z), (x, y1, z)], r, WHITE, 6, r * 0.6)]
    if yard and full():
        out += [pipe([(x - yard / 2, y1 - (y1 - y0) * 0.25, z), (x + yard / 2, y1 - (y1 - y0) * 0.25, z)], r * 0.5, WHITE, 4)]
        if scanner:
            out += [block((yard * 0.7, r * 2, r * 2.4), (x, y0 + (y1 - y0) * 0.5, z + r * 3), WHITE, r * 0.5), block((r * 3, r * 2, r * 5), (x, y0 + (y1 - y0) * 0.5 - r * 2, z + r * 2.4), WHITE)]
    return out


def tier(y, high, zb, zf, wb, wf, rb=0.4, rf=0.8, pane=2.6, window=0.95, sill=1.0, rake=0.3, bow=0.0, frame=0.4, deep=0.05, where="side front back", wall=TOP, glass=GLASS, roof=None):
    """One deck of a ship's house: its walls with a row of windows about `pane` apart."""
    ns = max(1, round((zf - zb) / pane))
    nf = max(1, round(2 * wf / pane))
    nb = max(1, round(2 * wb / pane))
    if not full():
        ns = nf = nb = 1
        frame = 0
    at = lambda h_: (y + h_, zb, zf - rake * h_ / high, wb, wf, rb, rf, bow)  # noqa: E731
    return cabin([at(0), at(sill), at(sill + window), at(high)], [wall, (glass, wall, where), wall], ns, nf, nb, (frame, 0.02), deep, roof)


def plate(y, thick, zb, zf, wb, wf, rb=0.5, rf=1.0, bow=0.0, wall=TOP, roof=DECK):
    """A deck's slab, standing out past the house under it."""
    return cabin([(y - thick, zb, zf, wb, wf, rb, rf, bow), (y, zb, zf, wb, wf, rb, rf, bow)], [wall], 1, 3, 1, roof=roof)


def bridge(y, zb, zf, w, wing, high=2.7, wall=TOP):
    """A wheelhouse: windows leaning out all round it, and its wings to the ship's sides."""
    at = lambda h_, lean: (y + h_, zb, zf + lean, w, w, 0.2, 0.5, 0.4)  # noqa: E731
    k = 4 if full() else 1
    out = [cabin([at(0, 0), at(1.0, 0), at(2.05, 0.35), at(high, 0.4)], [wall, (GLASS, wall, "side front back"), wall], 2 if full() else 1, max(3, round(w * 1.1)) if full() else 1, k, 0.09, 0.05),
           plate(y + high + 0.15, 0.2, zb - 0.3, zf + 0.8, w + 0.3, w + 0.3, 0.3, 0.6, 0.4, wall, wall)]
    if wing > w:
        out += [plate(y + 0.05, 0.2, zf - 2.6, zf + 0.2, wing, wing, 0.2, 0.3)]
        for s in SIDES:
            q = cabin([(y, zf - 2.5, zf + 0.1, 0.06, 0.06, 0.01, 0.01), (y + 1.1, zf - 2.5, zf + 0.1, 0.06, 0.06, 0.01, 0.01)], [wall], 1, 1, 1)
            f = block((wing - w, 1.1, 0.08), (s * (wing + w) / 2, y, zf + 0.1), wall)
            p = moved([q], s * wing)
            out += p + [f]
    return out


def windlass(h, u, k=1.0):
    """The gear on a ship's forecastle: two windlasses, bollards, its anchors in their pockets."""
    if not full():
        return []
    y, z = h.sheer(u) - 0.9 * k, h.z(u, 5)
    out = []
    for s in SIDES:
        out += [drum(0.55 * k, 1.3 * k, (s * 1.6 * k, y + 0.7 * k, z), GREY, "X", 12), block((0.3 * k, 1.1 * k, 1.2 * k), (s * 0.75 * k, y, z), GREEN_DECK, 0.1 * k), block((0.3 * k, 1.1 * k, 1.2 * k), (s * 2.4 * k, y, z), GREEN_DECK, 0.1 * k)]
        out += [drum(0.22 * k, 0.9 * k, (s * 3.0 * k, y + 0.45 * k, z - 3 * k - d * 0.8 * k), DARK, "Y", 8) for d in (0, 1)]
        a = h.at(0.945, h.sheer(1) * 0.6, 0.12 * k)
        out += [block((0.5 * k, 1.7 * k, 0.4 * k), (s * a[0], a[1], a[2]), DARK, 0.1 * k), block((0.6 * k, 0.4 * k, 1.5 * k), (s * a[0], a[1] - 0.2 * k, a[2]), DARK, 0.1 * k)]
    return out


def bulb(h, r, l):
    u = 0.9
    return [ball(r, (0, h.bottom(0.5) * 0.62, h.z(1, 0) - l * 0.18), FOUL, (0.8, 1, l / r / 2), 12, 8)]


def bollards(h, places, k=1.0):
    return [drum(0.2 * k, 0.8 * k, (s * (h.half(u, h.sheer(u)) - 0.9 * k), h.sheer(u) + 0.4 * k, h.z(u, 5) + d * 0.5 * k), DARK, "Y", 8) for u in places for s in SIDES for d in SIDES] if full() else []


def tug():
    """A 28 m harbour tug: fendered all round, a tall wheelhouse, twin funnels, a towing winch."""
    L, B = 28.0, 10.4
    h = Hull(L, B, (2.0, 2.0, 4.1), 3.4, plan=(0.4, 0.9, 2.9), water=(0.4, 0.8, 2.3, 0.93), stem=(0.05, 0.1), keel=0.5, flare=0.7)
    p = [h.build({"hull": HULL, "band": BAND, "boot": BOOT, "bottom": FOUL}, deck_only(GREEN_DECK, 0.2, 0.75, 0.1, BAND), stations=30, band=0.24, boot=0.3)]
    p += rub(h, 0, 0.86, 0.5, 0.32, RUBBER, 20, 0.1)
    # The bow's big cylinder fender, wrapped round the stem; tyres along the sides.
    n = 10 if full() else 4
    a = h.edge(0.86, 0.995, n, -0.55, 0.22)
    p.append(pipe(a + [(0, a[-1][1], a[-1][2] + 0.35)] + [(-x, y, z) for x, y, z in reversed(a)], 0.55, RUBBER, 9))
    if full():
        p += [ring(0.62, 0.22, (s * (h.half(u, 1.0) + 0.3), 0.95, h.z(u, 1)), RUBBER, "X", 16) for s in SIDES for u in (0.12, 0.24, 0.36, 0.48, 0.6, 0.72)]
    d = 1.4
    p += [tier(d, 2.7, -3.6, 8.2, 3.5, 2.7, 0.4, 1.3, 1.7, 0.7, 1.35, 0.1, 0.4, 0.42), plate(d + 2.75, 0.18, -4.6, 8.7, 3.9, 3.0, 0.5, 1.4, 0.4),
          tier(d + 2.75, 2.4, 0.2, 6.8, 2.6, 2.2, 0.3, 0.9, 1.5, 0.7, 1.1, 0.2, 0.3, 0.38), plate(d + 5.2, 0.15, -0.6, 7.3, 3.0, 2.6, 0.4, 1.0, 0.3)]
    y = d + 5.2
    # The wheelhouse: glass nearly from knee to roof, to see the tow.
    p += [cabin([(y, 1.6, 5.7, 2.0, 1.75, 0.5, 0.8, 0.25), (y + 0.7, 1.6, 5.8, 2.05, 1.8, 0.5, 0.8, 0.25), (y + 2.2, 1.4, 6.2, 2.2, 1.95, 0.5, 0.8, 0.25), (y + 2.5, 1.35, 6.3, 2.25, 2.0, 0.5, 0.8, 0.25), (y + 2.65, 1.6, 6.0, 2.0, 1.75, 0.5, 0.8, 0.25)], [TOP, (GLASS, TOP, "side front back"), TOP, TOP], 3, 4, 3, 0.07, 0.04)]
    for s in SIDES:
        p += funnel(1.2, 1.7, 3.6, -2.2, d + 2.75, BAND, TOP, s * 2.4)
    p += mast(3.2, y + 2.6, y + 7.2, 0.14, 2.6) + small(lambda: drum(0.13, 0.5, (1.0, y + 2.9, 4.6), STEEL, "Z", 8), lambda: drum(0.13, 0.5, (-1.0, y + 2.9, 4.6), STEEL, "Z", 8), lambda: pipe([(1.4, y + 2.6, 2.2), (1.5, y + 6.2, 1.9)], 0.03, WHITE, 4, 0.01))
    # The aft deck: the towing winch, the hook's post, the tow bows over the deck, a crane, lockers.
    p += [drum(0.95, 2.6, (0, d + 1.0, -5.4), ROPE, "X", 16), block((0.35, 1.9, 2.1), (1.5, d, -5.4), YELLOW, 0.2), block((0.35, 1.9, 2.1), (-1.5, d, -5.4), YELLOW, 0.2), block((0.9, 1.5, 0.9), (0, d, -8.6), YELLOW, 0.15)]
    for z in (-7.2, -10.4) if full() else (-8.6,):
        x = h.half(h.u(z), 2) - 0.5
        p.append(pipe([(x, d, z), (x * 0.9, d + 1.8, z), (x * 0.5, d + 2.6, z), (-x * 0.5, d + 2.6, z), (-x * 0.9, d + 1.8, z), (-x, d, z)], 0.12, YELLOW, 6))
    if full():
        p += rail([(3.7, d + 2.75, 7.0), (3.8, d + 2.75, 3.0), (3.8, d + 2.75, -1.0), (3.8, d + 2.75, -4.4), (0, d + 2.75, -4.5), (-3.8, d + 2.75, -4.4), (-3.8, d + 2.75, -1.0), (-3.8, d + 2.75, 3.0), (-3.7, d + 2.75, 7.0)], 1.0, STEEL, 1, 0.03)
        p += [drum(0.6, 1.8, (0, 3.9, 10.4), ROPE, "X", 14), block((0.25, 1.5, 1.5), (1.05, 3.0, 10.4), YELLOW, 0.2), block((0.25, 1.5, 1.5), (-1.05, 3.0, 10.4), YELLOW, 0.2)]
        p += [drum(0.35, 1.1, (s * 3.1, d + 3.35, -3.4), WHITE, "X", 10) for s in SIDES]
    p += lamps(2.5, y + 1.0, 4.4) + buoy(3.62, d + 4.0, 0.5) + buoy(-3.62, d + 4.0, 0.5) + bollards(h, (0.06, 0.4), 0.8)
    return finish("tug", p, L, B, {"mast": [0, y + 7.2, 3.2], "port": [2.6, y + 1, 4.4], "stern": [0, 2.8, -L / 2], "windows": [[s * 2.6, d + 4.2, z] for s in SIDES for z in (1.5, 4.5)]})


def pilot():
    """A 16 m pilot (or rescue) launch: a deep V hull in a fender, a strong cabin, grab rails."""
    L, B = 16.0, 5.0
    h = Hull(L, B, (1.35, 1.4, 2.1), 1.1, plan=(0.45, 0.93, 2.6), water=(0.4, 0.94, 1.7, 0.87), stem=(0.12, 0.09), v=True, keel=0.5, flare=0.8)
    p = [h.build({"hull": HULL, "band": BAND, "boot": BOOT, "bottom": FOUL}, deck_only(DECK, 0.08, 0.02, 0.06), stations=28, band=0.22, boot=0.14)]
    n = 16 if full() else 6
    a = h.edge(0, 0.995, n, -0.12, 0.05)
    p.append(pipe(a + [(0, a[-1][1], a[-1][2] + 0.15)] + [(-x, y, z) for x, y, z in reversed(a)], 0.17, RUBBER, 7))
    d = 1.4
    p += [cabin([(d, -3.4, 3.4, 1.85, 1.35, 0.15, 0.4, 0.2), (d + 0.75, -3.4, 3.1, 1.82, 1.3, 0.15, 0.4, 0.2), (d + 1.65, -3.3, 1.9, 1.68, 1.18, 0.15, 0.35, 0.18), (d + 1.9, -3.25, 1.6, 1.62, 1.12, 0.15, 0.35, 0.18), (d + 2.0, -3.0, 1.2, 1.35, 0.9, 0.15, 0.3, 0.15)], [TOP, (GLASS, TOP, "side front back"), BAND, TOP], 5, 3, 2, 0.08, 0.03)]
    r = d + 2.0
    p += [pipe([(s * 1.1, r - 0.1, -2.6), (s * 0.55, r + 1.5, -2.9)], 0.06, WHITE, 6) for s in SIDES] + [pipe([(0.6, r + 1.5, -2.9), (-0.6, r + 1.5, -2.9)], 0.06, WHITE, 6)] + radar(0, r + 1.5, -2.9, 0.4) + mast(-2.9, r + 1.7, r + 3.4, 0.05)
    if full():
        for s in SIDES:
            p += rail([(s * 1.98, d + 0.02, z) for z in (-3.2, -1.6, 0.0, 1.4)] + [(s * 1.62, d + 0.3, 3.0)], 1.0, STEEL, 1, 0.022)
            p += rail(h.edge(0.02, 0.24, 3, 0.02, -0.22, s), 1.0, STEEL, 1, 0.022)
            p.append(pipe([(s * 0.9, r + 0.1, -0.5), (s * 0.95, r + 2.9, -0.8)], 0.016, WHITE, 4, 0.007))
        p += [block((0.9, 0.14, 0.3), (0, r, 0.6), LAMP_RED, 0.05), block((0.25, 0.22, 0.2), (0.7, r, 0.7), STEEL, 0.05), block((1.2, 0.5, 0.9), (0, d, -5.0), WHITE, 0.08), block((1.4, 0.06, 0.6), (0, 0.4, -L / 2 - 0.3), GREY, 0.1)]
    p += pulpit(h, 0.72, 0.9, 5, 0.25, 0.022) + lamps(1.5, d + 1.75, 0.8) + cleats(h, (0.05, 0.5, 0.9), 1.4) + buoy(-1.92, d + 0.55, -2.6) + buoy(1.92, d + 0.55, -2.6)
    return finish("pilot", p, L, B, {"mast": [0, r + 3.4, -2.9], "port": [1.6, d + 1.8, 0.8], "stern": [0, 1.4, -L / 2], "windows": [[s * 1.75, d + 1.2, z] for s in SIDES for z in (-1.5, 0.5)]})


def ferry():
    """A 38 m double-ended car ferry: an open car deck between tall sides, ramps up at both ends, the
    passenger deck bridging it with a wheelhouse on top, cars aboard."""
    L, B = 38.0, 11.0
    h = Hull(L, B, (1.9, 1.7, 1.9), 2.0, plan=(0.5, 0.72, 4.5), water=(0.5, 0.5, 2.8, 0.95), stem=(0.03, 0.1), keel=0.7)
    # (Both ends alike: the widest in the middle, the ends blunt.)
    h._wide = lambda u, shape: mix(shape[1], 1.0, (1 - abs(2 * u - 1) ** (3.0 if shape is h.plan else 2.2)))
    p = [h.build({"hull": HULL, "band": BAND, "boot": BOOT, "bottom": FOUL}, deck_only(DECK, 0.12, 0.0, 0.06), stations=26, band=0.3, boot=0.22)]
    p += rub(h, 0, 1, 0.35, 0.16, RUBBER, 16, 0.06)
    d = 1.75
    hh = 4.4
    for s in SIDES:
        x = s * (B / 2 - 0.55)
        # The sides of the car deck: a wall with big openings.
        w = cabin([(d, -11.5, 11.5, 0.4, 0.4, 0.1, 0.1), (d + 1.3, -11.5, 11.5, 0.4, 0.4, 0.1, 0.1), (d + 3.4, -11.3, 11.3, 0.4, 0.4, 0.1, 0.1), (d + hh, -11.0, 11.0, 0.4, 0.4, 0.1, 0.1)], [TOP, (DARK, TOP, "side"), TOP], 7, 1, 1, 0.35, 0.12)
        p += moved([w], x)
        b = cabin([(d, -16.5, 16.5, 0.08, 0.08, 0.02, 0.02), (d + 1.1, -16.2, 16.2, 0.08, 0.08, 0.02, 0.02)], [BAND], 1, 1, 1)
        p += moved([b], s * (B / 2 - 1.0))
    y = d + hh
    p += [plate(y + 0.1, 0.35, -12.0, 12.0, B / 2, B / 2, 0.8, 0.8), tier(y + 0.1, 2.6, -9.2, 9.2, B / 2 - 1.3, B / 2 - 1.3, 0.6, 0.6, 1.7, 1.0, 0.95, 0.2, 0.3, 0.16), plate(y + 2.85, 0.2, -10.2, 10.2, B / 2 - 0.7, B / 2 - 0.7, 0.8, 0.8)]
    t = y + 2.85
    p += [cabin([(t, -2.4, 2.4, 1.9, 1.9, 0.5, 0.5, 0.2), (t + 0.9, -2.4, 2.4, 1.9, 1.9, 0.5, 0.5, 0.2), (t + 2.0, -2.7, 2.7, 2.1, 2.1, 0.5, 0.5, 0.2), (t + 2.35, -2.75, 2.75, 2.15, 2.15, 0.5, 0.5, 0.2)], [TOP, (GLASS, TOP, "side front back"), TOP], 3, 3, 3, 0.08, 0.04)]
    for s in SIDES:
        p += funnel(0.9, 1.4, 2.6, -5.5, t, BAND, TOP, s * 3.0)
    p += mast(0, t + 2.35, t + 6.0, 0.1, 2.0)
    # The ramps, raised, and their hoists.
    for e in SIDES:
        z = e * (L / 2 - 0.4)
        ramp = [[(-2.9, d + 0.05, z - e * 0.3), (2.9, d + 0.05, z - e * 0.3)], [(-2.9, d + 2.1, z + e * 2.6), (2.9, d + 2.1, z + e * 2.6)]]
        p += [sheet([[(q[0], q[1] + dy, q[2]) for q in row] for row in ramp], m, 0.02) for dy, m in ((0, GREY), (0.18, DECK))]
        for s in SIDES:
            p.append(pipe([(s * 3.4, d, z - e * 1.4), (s * 3.4, d + 3.6, z - e * 1.4)], 0.16, YELLOW, 6))
            if full():
                p.append(pipe([(s * 3.4, d + 3.5, z - e * 1.4), (s * 2.9, d + 2.2, z + e * 2.5)], 0.03, STEEL, 3))
        if full():
            p += rail([(-4.6, y + 0.1, e * 9.6), (-4.6, y + 0.1, e * 11.7), (-1.5, y + 0.1, e * 11.8), (1.5, y + 0.1, e * 11.8), (4.6, y + 0.1, e * 11.7), (4.6, y + 0.1, e * 9.6)], 1.0, STEEL, 1, 0.03)
    if full():
        # Cars on deck, at both open ends.
        k = 0
        for x in (-2.6, 0, 2.6):
            for z in (-13.4, 13.4, -7.6, 7.6):
                k += 1
                c = [WHITE, BOXES[1], DARK, RED, GREY, BOXES[7], BOXES[6]][k * 3 % 7]
                p += [cabin([(d + 0.35, z - 2.1, z + 2.1, 0.85, 0.85, 0.2, 0.3), (d + 0.95, z - 2.1, z + 2.0, 0.86, 0.84, 0.2, 0.3)], [c], 1, 1, 1), cabin([(d + 0.95, z - 1.7, z + 1.0, 0.78, 0.74, 0.1, 0.1), (d + 1.45, z - 1.2, z + 0.3, 0.64, 0.62, 0.1, 0.1)], [GLASS], 1, 1, 1, roof=c)]
        p += [block((1.1, 0.45, 2.4), (s * 4.0, t, 4.5), ORANGE, 0.3, 0.1) for s in SIDES]
        p += [r for s in SIDES for r in rail([(s * 4.7, t, z) for z in (-10, -6, -2, 2, 6, 10)], 1.0, STEEL, 1, 0.03)]
    p += lamps(2.2, t + 1.0, 1.0) + buoy(4.6, t - 1.4, 9.2, "X") + buoy(-4.6, t - 1.4, -9.2, "X")
    return finish("ferry", p, L, B, {"mast": [0, t + 6, 0], "port": [2.3, t + 1, 1], "stern": [0, 3, -L / 2], "windows": [[s * (B / 2 - 1.3), y + 1.6, z] for s in SIDES for z in (-6, -2, 2, 6)]})


def fast():
    """A 34 m catamaran ferry: two slim hulls, a wide saloon of dark glass, the bridge on top."""
    L, B = 34.0, 9.4
    p = []
    for s in SIDES:
        h = Hull(L, B * 0.29, (1.9, 1.9, 2.9), 1.5, plan=(0.4, 0.95, 2.2), water=(0.4, 0.9, 1.5, 0.75), stem=(0.07, 0.03), keel=0.6, flare=0.8)
        p += moved([h.build({"hull": HULL, "band": BAND, "boot": BOOT, "bottom": FOUL_BLUE}, deck_only(NONSKID, 0.05, 0.0, 0.03), stations=22, band=0.25, boot=0.2)], s * B * 0.355)
    d = 2.0
    p += [cabin([(1.3, -16.4, 11.0, 4.0, 3.6, 0.2, 0.8, 0.8), (1.9, -16.4, 12.0, 4.6, 4.2, 0.2, 1.0, 1.0), (d + 0.15, -16.4, 12.1, 4.65, 4.2, 0.2, 1.0, 1.0)], [HULL, BAND], 4, 4, 1, roof=NONSKID),
          cabin([(d, -12.0, 10.6, 4.3, 3.6, 0.3, 1.2, 1.3), (d + 0.75, -12.0, 10.3, 4.28, 3.55, 0.3, 1.2, 1.3), (d + 1.95, -12.0, 8.6, 4.15, 3.3, 0.3, 1.1, 1.1), (d + 2.5, -12.2, 7.7, 4.1, 3.2, 0.3, 1.0, 1.0)], [TOP, (GLASS, TOP, "side front back"), TOP], 13, 6, 4, 0.06, 0.03),
          cabin([(d + 2.45, -14.0, 7.4, 4.25, 3.2, 0.4, 1.0, 1.0), (d + 2.62, -14.1, 7.6, 4.3, 3.25, 0.4, 1.0, 1.0)], [BAND], 3, 4, 1, roof=NONSKID),
          tier(d + 2.6, 2.3, -7.5, 5.6, 3.0, 2.4, 0.3, 0.9, 1.6, 0.95, 0.8, 1.0, 0.8, 0.09), plate(d + 5.0, 0.15, -8.5, 5.0, 3.2, 2.5, 0.4, 0.9, 0.7, TOP, TOP)]
    y = d + 5.0
    p += [cabin([(y, 0.2, 4.6, 1.8, 1.4, 0.4, 0.7, 0.5), (y + 0.55, 0.2, 4.5, 1.8, 1.4, 0.4, 0.7, 0.5), (y + 1.4, 0.3, 3.7, 1.7, 1.25, 0.4, 0.6, 0.45), (y + 1.7, 0.4, 3.3, 1.6, 1.15, 0.4, 0.6, 0.4)], [TOP, (GLASS, TOP, "side front back"), TOP], 2, 5, 2, 0.06, 0.03)]
    p += [pipe([(s * 1.3, y, -1.2), (s * 0.5, y + 3.0, -1.8)], 0.1, WHITE, 6) for s in SIDES] + [pipe([(0.6, y + 3.0, -1.8), (-0.6, y + 3.0, -1.8)], 0.1, WHITE, 6)] + radar(0, y + 3.0, -1.8, 0.6) + mast(-1.8, y + 3.2, y + 5.2, 0.06)
    if full():
        p += rail([(4.1, d + 0.15, -12.3), (4.4, d + 0.15, -16.2), (1.5, d + 0.15, -16.3), (-1.5, d + 0.15, -16.3), (-4.4, d + 0.15, -16.2), (-4.1, d + 0.15, -12.3)], 1.0, STEEL, 1, 0.03)
        p += rail([(2.9, d + 2.62, -8), (4.1, d + 2.62, -8.6), (4.1, d + 2.62, -11), (4.1, d + 2.62, -13.9), (0, d + 2.62, -14.0), (-4.1, d + 2.62, -13.9), (-4.1, d + 2.62, -11), (-4.1, d + 2.62, -8.6), (-2.9, d + 2.62, -8)], 1.0, STEEL, 1, 0.03)
        p += [block((2.6, 0.45, 0.6), (x, d + 2.62, z), CUSHION_DARK, 0.1) for x in (-1.9, 1.9) for z in (-9.6, -11.0, -12.4)]
        p += [drum(0.45, 1.5, (s * 3.6, d + 3.05, -6 + 2.2 * k), WHITE, "Z", 10) for s in SIDES for k in range(4)]
    p += lamps(1.75, y + 1.5, 2.2) + buoy(4.35, d + 1.4, -11.6) + buoy(-4.35, d + 1.4, -11.6)
    return finish("fast", p, L, B, {"mast": [0, y + 5.2, -1.8], "port": [1.85, y + 1.5, 2.2], "stern": [0, 3, -L / 2], "windows": [[s * 4.25, d + 1.4, z] for s in SIDES for z in (-9, -4, 1, 6)]})


def work():
    """A 44 m offshore supply ship: the house right forward, a long open deck of cargo, a crane."""
    L, B = 44.0, 11.0
    h = Hull(L, B, (2.4, 2.4, 6.2), 3.6, plan=(0.5, 0.95, 3.0), water=(0.45, 0.85, 2.0, 0.94), stem=(0.07, 0.08), keel=0.6, flare=0.8)

    def inner(u, w, s):
        low = 1.9 if u < 0.6 else s - 0.3
        return [(w - 0.15, s + 0.03, BAND), (w - 0.18, low, BAND), (w * 0.5, low + 0.04, WOOD if u < 0.6 else DECK), (0, low + 0.06, WOOD if u < 0.6 else DECK)]

    p = [h.build({"hull": HULL, "band": BAND, "boot": BOOT, "bottom": FOUL}, inner, (0.6,), stations=28, band=0.2, boot=0.3)]
    p += rub(h, 0, 0.62, 0.6, 0.2, RUBBER, 12, 0.06)
    d = 2.0
    p += h.fit([tier(d, 3.0, 4.0, 17.2, B / 2 - 0.3, 3.4, 0.3, 1.2, 2.2, 0.7, 1.6, 0.1, 0.4, 0.55)], 0.3) + [plate(d + 3.05, 0.15, 3.4, 17.0, B / 2, 3.6, 0.3, 1.2, 0.4),
          tier(d + 3.0, 2.7, 4.8, 16.0, 4.6, 3.3, 0.3, 1.2, 2.0, 0.75, 1.1, 0.2, 0.4, 0.45), plate(d + 5.8, 0.15, 4.0, 16.2, 5.0, 3.6, 0.3, 1.2, 0.4),
          tier(d + 5.7, 2.6, 5.6, 14.6, 4.0, 3.0, 0.3, 1.1, 2.0, 0.75, 1.1, 0.2, 0.4, 0.45), plate(d + 8.4, 0.15, 5.0, 15.0, 4.4, 3.4, 0.3, 1.2, 0.4)]
    y = d + 8.4
    p += [cabin([(y, 7.0, 13.2, 3.4, 2.8, 0.5, 0.9, 0.5), (y + 0.8, 7.0, 13.3, 3.4, 2.8, 0.5, 0.9, 0.5), (y + 2.1, 6.8, 13.8, 3.6, 3.0, 0.5, 0.9, 0.5), (y + 2.6, 6.7, 13.9, 3.65, 3.05, 0.5, 0.9, 0.5)], [TOP, (GLASS, TOP, "side front back"), TOP], 4, 6, 5, 0.09, 0.05)]
    for s in SIDES:
        p += funnel(1.1, 2.0, 4.5, 6.2, d + 5.8, BAND, TOP, s * 3.9)
    p += mast(10.0, y + 2.6, y + 8.0, 0.16, 3.0) + [ball(0.55, (1.6, y + 3.3, 8.6), WHITE), ball(0.4, (-1.6, y + 3.1, 8.6), WHITE)]
    # The deck: containers and tanks, the crane, the stern's roller and A-frame.
    p += [block((2.4, 2.6, 6.0), (-2.6, d, -4.6), BOXES[1], 0.03), block((2.4, 2.6, 6.0), (0.2, d, -4.6), BOXES[0], 0.03), block((2.4, 2.2, 3.0), (2.8, d, -11.0), BOXES[2], 0.05), drum(1.0, 4.0, (-2.4, d + 1.1, -11.6), WHITE, "Z", 12)]
    p += [drum(0.55, 3.2, (4.2, d + 1.6, 0.4), YELLOW, "Y", 10), block((1.5, 1.5, 2.2), (4.2, d + 3.2, 0.2), YELLOW, 0.2), pipe([(4.2, d + 4.4, 0), (3.4, d + 8.4, -7.5)], 0.28, YELLOW, 5, 0.18), pipe([(3.4, d + 8.4, -7.5), (2.4, d + 5.2, -11.0)], 0.2, YELLOW, 5, 0.12)]
    for s in SIDES:
        p.append(pipe([(s * 4.3, d, -20.6), (s * 3.6, d + 6.2, -21.6)], 0.32, YELLOW, 6))
    p += [pipe([(3.7, d + 6.2, -21.6), (-3.7, d + 6.2, -21.6)], 0.32, YELLOW, 6), drum(0.7, 5.0, (0, 1.9, -21.8), STEEL, "X", 12)]
    if full():
        p += [pipe([(2.4, d + 5.2, -11.0), (2.4, d + 3.4, -11.0)], 0.03, DARK, 3)] + [block((0.06, 2.4, 0.08), (x, d + 0.1, -7.55 + 0.75 * k), GREY) for x in (-3.82, 1.42) for k in range(8)]
        for a, w0, w1, zb, zf in ((d + 3.05, B / 2 - 0.2, 4.4, 3.6, 13.5), (d + 5.8, 4.85, 4.3, 4.2, 12.5), (d + 8.4, 4.25, 3.8, 5.2, 12.5)):
            side = [(mix(w0, w1, t / 4), a, mix(zb, zf, t / 4)) for t in range(5)]
            p += rail([(-x, y0, z) for x, y0, z in reversed(side)] + side, 1.0, STEEL, 1, 0.03)
        p += [block((1.5, 1.0, 3.6), (s * 4.2, d + 5.8, 9.4), ORANGE, 0.5, 0.2) for s in SIDES]
    p += windlass(h, 0.92, 0.7) + bollards(h, (0.05, 0.3), 0.9) + lamps(3.6, y + 1.2, 11)
    return finish("work", p, L, B, {"mast": [0, y + 8, 10], "port": [3.7, y + 1.3, 11], "stern": [0, 3, -L / 2], "windows": [[s * 4.6, d + 4.5, z] for s in SIDES for z in (6.5, 9.5, 12.5)] + [[s * 4.0, d + 7.2, z] for s in SIDES for z in (7.5, 11)]})


def navy():
    """A 62 m patrol ship: a sharp flared hull, faceted sides, a gun, a lattice of sensors, boats."""
    L, B = 62.0, 10.4
    h = Hull(L, B, (3.0, 3.2, 5.6), 3.0, plan=(0.42, 0.9, 1.9), water=(0.4, 0.88, 1.4, 0.88), stem=(0.09, 0.05), keel=0.55, flare=0.75)
    p = [h.build({"hull": HULL, "band": HULL, "boot": BOOT, "bottom": FOUL}, deck_only(DARK, 0.1, 0.0, 0.05, HULL), stations=30, band=0.2, boot=0.35)]
    d = 3.15
    slope = lambda y0, high, zb, zf, wb, wf, strips=None, rake=2.0, bow=0.4: cabin([(y0, zb, zf, wb, wf, 0.15, 0.6, bow), (y0 + high, zb + 0.6, zf - rake, wb - high * 0.16, wf - high * 0.16, 0.15, 0.6, bow)], [TOP], 4, 3, 1, roof=DARK)  # noqa: E731
    p += [slope(d, 3.0, -13, 11.5, 4.6, 3.7), slope(d + 3.0, 2.6, -8, 8.6, 3.7, 3.1, rake=1.2)]
    y = d + 5.6
    p += [cabin([(y, 0.0, 6.6, 3.1, 2.4, 0.4, 0.9, 0.5), (y + 0.9, 0.0, 6.7, 3.1, 2.4, 0.4, 0.9, 0.5), (y + 1.7, 0.1, 6.4, 3.0, 2.3, 0.4, 0.9, 0.5), (y + 2.5, 0.3, 5.6, 2.8, 2.1, 0.4, 0.8, 0.45)], [TOP, (GLASS, TOP, "side front"), TOP], 5, 6, 1, 0.09, 0.05, DARK)]
    r = y + 2.5
    # The mast: a tapered tower, its scanners, a dome each side; the funnel aft of it.
    p += [cabin([(r, -0.6, 2.8, 1.1, 0.8, 0.1, 0.1), (r + 4.6, 0.3, 1.7, 0.45, 0.35, 0.05, 0.05)], [TOP], 1, 1, 1), pipe([(0, r + 4.5, 1.0), (0, r + 8.0, 1.0)], 0.12, TOP, 6, 0.05), pipe([(-2.0, r + 3.6, 1.0), (2.0, r + 3.6, 1.0)], 0.09, TOP, 5), block((3.4, 0.5, 0.35), (0, r + 4.8, 1.4), DARK, 0.1)]
    p += [ball(0.6, (s * 2.0, r + 0.7, 2.0), WHITE) for s in SIDES]
    p += [cabin([(y, -6.8, -3.4, 1.7, 1.5, 0.3, 0.3), (y + 2.6, -6.9, -4.2, 1.2, 1.0, 0.3, 0.3), (y + 2.9, -6.9, -4.2, 1.15, 0.95, 0.3, 0.3)], [TOP, DARK], 2, 1, 1, roof=BLACK)]
    # The gun forward, two small ones, the boats in their bays, the flight deck aft.
    gz = 18.0
    gy = h.sheer(h.u(gz))
    p += [drum(1.5, 0.4, (0, gy + 0.2, gz), DARK, "Y", 14), cabin([(gy + 0.4, gz - 1.6, gz + 1.5, 1.3, 1.0, 0.2, 0.3), (gy + 1.9, gz - 1.2, gz + 0.5, 0.8, 0.6, 0.2, 0.2)], [TOP], 1, 1, 1), pipe([(0, gy + 1.3, gz + 1.0), (0, gy + 1.9, gz + 5.6)], 0.14, DARK, 6, 0.09)]
    if full():
        for s in SIDES:
            p += [pipe([(s * 3.4, d + 3.0 + 1.0, -6.5), (s * 3.4, d + 3.0 + 1.1, -5.0)], 0.06, DARK, 5), drum(0.35, 0.9, (s * 3.4, d + 3.45, -6.9), TOP, "Y", 8)]
            p += [ball(1, (s * 4.35, d + 1.35, -3.5), DARK, (0.65, 0.5, 3.2), 10, 8), block((0.7, 0.7, 1.0), (s * 4.3, d + 1.6, -4.0), GREY, 0.1), pipe([(s * 3.6, d + 3.0, -1.5), (s * 4.6, d + 3.2, -1.5), (s * 4.5, d + 1.6, -1.5)], 0.09, TOP, 4), pipe([(s * 3.6, d + 3.0, -5.6), (s * 4.6, d + 3.2, -5.6), (s * 4.5, d + 1.6, -5.6)], 0.09, TOP, 4)]
            p += rail(h.edge(0.02, 0.3, 7, 0.02, -0.2, s), 1.0, GREY, 1, 0.03) + rail(h.edge(0.7, 0.96, 7, 0.02, -0.2, s), 1.0, GREY, 1, 0.03)
        p += [ring(3.2, 0.08, (0, 3.28, -22), WHITE, "Y", 28, 4), block((0.3, 0.05, 3.0), (0.9, 3.24, -22), WHITE), block((0.3, 0.05, 3.0), (-0.9, 3.24, -22), WHITE), block((1.6, 0.05, 0.3), (0, 3.24, -22), WHITE)]
    p += windlass(h, 0.93, 0.5) + bollards(h, (0.04, 0.9), 0.7) + lamps(3.1, y + 0.6, 4)
    return finish("navy", p, L, B, {"mast": [0, r + 8, 1], "port": [3.2, y + 0.7, 4], "stern": [0, 3.4, -L / 2], "windows": [[s * 3.1, y + 1.3, z] for s in SIDES for z in (1.5, 4.5)]})


def house(h, y, decks, zb, zf, w, wf, wing, high=2.75, step=0.35, pane=2.8, back=0.0):
    """A big ship's house: decks of windows one over another with their slabs, the bridge on top."""
    out = []
    for k in range(decks):
        a, b = zb + back * k, zf - step * k
        out.append(tier(y + k * high, high, a, b, w - 0.12 * k, wf - 0.12 * k, 0.3, 0.8, pane, 0.85, 1.05, 0.0, 0.0, 0.7))
        out.append(plate(y + (k + 1) * high, 0.14, a - 1.2, b + 0.5, w + 0.5, wf + 0.5, 0.4, 0.8))
    top = y + decks * high
    return out + bridge(top, zb + back * decks + 1.0, zf - step * decks + 0.3, w - 1.2, wing), top


def cargo():
    """A 180 m container ship: boxes stacked nine across between lashing bridges, the house aft."""
    L, B = 180.0, 28.0
    h = Hull(L, B, (9.0, 9.0, 14.5), 9.5, plan=(0.45, 0.88, 2.9), water=(0.42, 0.6, 2.0, 0.98), stem=(0.045, 0.02), keel=0.75, flare=1.5)

    def inner(u, w, s):
        low = 9.0 if u < 0.89 else s - 1.1
        return [(w - 0.3, s + 0.02, BAND), (w - 0.4, low, BAND), (w * 0.5, low + 0.05, RED_DECK), (0, low + 0.1, RED_DECK)]

    p = [h.build({"hull": HULL, "band": HULL, "boot": BAND, "bottom": BAND}, inner, (0.89,), stations=34, band=0.12, boot=1.2)] + bulb(h, 2.6, 13)
    d = 9.0
    random.seed(11)
    bays = 10
    z0, z1 = -44.0, 69.0
    pitch = (z1 - z0) / bays
    for r in range(bays):
        z = z0 + (r + 0.5) * pitch
        across = 10
        while across * 2.55 / 2 > h.half(h.u(z + 6), 9.0) + 0.4:
            across -= 2
        base = max(d, h.sheer(h.u(z)) - 1.2)
        p.append(block((across * 2.55, 1.0, 12.4), (0, base, z), GREY))
        tall = [4, 5, 5, 6, 5, 5, 4, 5, 4, 3][r]
        last = 0
        for c in range(across):
            t = max(1, tall - (random.random() < 0.35) - (random.random() < 0.15))
            x = (c - (across - 1) / 2) * 2.55
            # (Only what's seen: a column's hidden boxes share one long one.)
            edge = c in (0, across - 1)
            for k in range(t):
                last = (last + 1 + int(random.random() * (len(BOXES) - 1))) % len(BOXES)
                if full() and (edge or k >= t - 2 or r in (0, bays - 1)):
                    p.append(block((2.42, 2.52, 12.1), (x, base + 1.0 + 2.6 * k, z), BOXES[last]))
                elif not full() and k == 0:
                    p.append(block((2.5, 2.6 * t, 12.1), (x, base + 1.0, z), BOXES[last]))
        if full():
            # A lashing bridge between the bays: posts and two walkways.
            zl = z + pitch / 2 - 0.05
            w = across * 2.55 / 2
            if r < bays - 1:
                p += [block((2 * w, 0.2, 0.7), (0, base + 1.0 + 2.6 * k, zl), GREY) for k in (1, 2)]
                p += [block((0.25, 6.4, 0.6), (x, base, zl), GREY) for x in (-w + 0.2, -w / 3, w / 3, w - 0.2)]
    hs, top = house(h, d, 6, -63.0, -52.0, 12.0, 12.0, B / 2 + 0.2)
    p += hs + funnel(6.0, 8.0, 12.0, -72.0, d + 9, BAND, TOP)
    p += [tier(d, 9.0, -78.0, -64.0, 8.0, 8.0, 0.4, 0.4, 4.0, 0.8, 5.0, 0.0, 0.0, 1.0)]
    p += mast(-55.5, top + 2.8, top + 10, 0.35, 6) + mast(80.0, h.sheer(0.94) - 1, h.sheer(0.94) + 11, 0.4, 3, scanner=False)
    for s in SIDES:
        p += lifeboat(s * 13.0, d + 7.0, -66.0, 7.5)
    if full():
        # The stern's gangway, the deck cranes' king posts, rails along the forecastle.
        p += rail(h.edge(0.01, 0.12, 4, -0.0, -0.4, 1), 1.1, STEEL, 1, 0.06) + rail(h.edge(0.01, 0.12, 4, 0.0, -0.4, -1), 1.1, STEEL, 1, 0.06)
        p += [ball(0.9, (s * 4.0, top + 4.0, -58), WHITE) for s in SIDES]
    p += windlass(h, 0.945, 1.3) + bollards(h, (0.03, 0.08), 1.6)
    return finish("cargo", p, L, B, {"mast": [0, top + 10, -55.5], "port": [B / 2, top + 1, -53], "stern": [0, d + 1, -L / 2], "windows": [[s * 12.1, d + 1.4 + 2.75 * k, z] for s in SIDES for k in (1, 3, 5) for z in (-56,)] + [[x, d + 1.4 + 2.75 * 4, -53.0] for x in (-6, 0, 6)]})


def tanker():
    """A 180 m tanker: a long low deck of pipes, the manifold and its crane amidships, the house aft."""
    L, B = 180.0, 30.0
    h = Hull(L, B, (7.5, 7.5, 11.0), 10.5, plan=(0.45, 0.88, 3.6), water=(0.45, 0.62, 2.8, 0.99), stem=(0.03, 0.02), keel=0.78, flare=1.2)

    def inner(u, w, s):
        low = 7.5 if u < 0.92 else s - 0.9
        return [(w - 0.15, s + 0.02, BAND), (w - 0.2, low, BAND), (w * 0.5, low + 0.15, RED_DECK if u < 0.92 else GREEN_DECK), (0, low + 0.3, RED_DECK if u < 0.92 else GREEN_DECK)]

    p = [h.build({"hull": HULL, "band": HULL, "boot": BAND, "bottom": BAND}, inner, (0.92,), stations=32, band=0.12, boot=1.6)] + bulb(h, 2.8, 12)
    d = 7.7
    # Pipes the deck's length on their racks, the catwalk over them, tank hatches and vents.
    for x in (-2.4, -1.5, -0.6, 0.6, 1.5, 2.4) if full() else (-1.5, 1.5):
        p.append(pipe([(x, d + 1.3, -50), (x, d + 1.3, 70)], 0.3 if full() else 0.6, GREY if abs(x) != 1.5 else RED, 7))
    p.append(block((1.3, 0.15, 122), (4.2, d + 2.3, 10), STEEL))
    for k in range(13 if full() else 4):
        z = -49 + k * (118 / (12 if full() else 3))
        p.append(block((9.2, 0.3, 0.4), (0.8, d + 0.85, z), GREY))
        if full():
            p += [block((0.3, 2.3, 0.3), (x, d, z), GREY) for x in (-3.4, 3.7, 4.8)]
            for s in SIDES:
                p += [drum(0.75, 0.9, (s * 8.6, d + 0.4, z + 3), GREY, "Y", 12), drum(0.85, 0.15, (s * 8.6, d + 0.92, z + 3), RED_DECK, "Y", 12), pipe([(s * 10.6, d - 0.1, z + 5), (s * 10.6, d + 2.0, z + 5)], 0.16, WHITE, 6), ball(0.3, (s * 10.6, d + 2.1, z + 5), WHITE, segs=8, rings=5)]
    if full():
        p += [r for s in SIDES for r in rail([(4.2 + s * 0.62, d + 2.45, -50 + 10 * k) for k in range(13)], 0.9, STEEL, 1, 0.05)]
        p += [r for s in SIDES for r in rail(h.edge(0.2, 0.9, 22, 0.02, -0.5, s), 1.1, STEEL, 1, 0.05, 2)]
    # The manifold: pipes across to both sides, the hose crane beside it.
    for k in range(5 if full() else 2):
        z = 4 + k * 1.7 * (1 if full() else 3)
        p.append(pipe([(-12, d + 1.9, z), (12, d + 1.9, z)], 0.32, GREY, 7))
        if full():
            p += [drum(0.5, 0.25, (s * 12.0, d + 1.9, z), RED, "X", 10) for s in SIDES]
    p += [block((3.2, 0.5, 11), (s * 11.6, d, 7.4), GREEN_DECK, 0.2) for s in SIDES]
    p += [drum(0.9, 9.0, (-6.0, d + 4.5, 0), YELLOW, "Y", 12), block((2.2, 2.0, 2.6), (-6.0, d + 9.0, 0), YELLOW, 0.3), pipe([(-6.0, d + 10.4, 0.6), (-6.0, d + 13.5, 19)], 0.5, YELLOW, 4, 0.3)]
    hs, top = house(h, d, 5, -72.0, -58.0, 12.5, 12.5, B / 2 + 0.2)
    p += hs + funnel(5.5, 8.0, 12.0, -79.0, d + 6, BAND, TOP) + [tier(d, 6.0, -84.0, -72.5, 8.0, 8.0, 0.4, 0.4, 4.0, 0.8, 3.0, 0.0, 0.0, 1.0)]
    p += mast(-62.0, top + 2.8, top + 10, 0.35, 6) + mast(80.0, h.sheer(0.94) - 1, h.sheer(0.94) + 11, 0.4, 3, scanner=False)
    for s in SIDES:
        p += lifeboat(s * 13.4, d + 6.6, -76.0, 7.5)
    p += windlass(h, 0.945, 1.3) + bollards(h, (0.03, 0.08), 1.6)
    return finish("tanker", p, L, B, {"mast": [0, top + 10, -62], "port": [B / 2, top + 1, -59], "stern": [0, d + 1, -L / 2], "windows": [[s * 12.6, d + 1.4 + 2.75 * k, -64] for s in SIDES for k in (0, 2, 4)] + [[x, d + 1.4 + 2.75 * 3, -59.0] for x in (-6, 0, 6)]})


def icebreaker():
    """A 105 m icebreaker: a bluff raked bow, a tall house with its bridge, twin cranes, a helideck."""
    L, B = 105.0, 24.0
    h = Hull(L, B, (6.0, 6.2, 10.5), 8.0, plan=(0.45, 0.9, 2.6), water=(0.45, 0.8, 2.0, 0.92), stem=(0.07, 0.14), keel=0.5, flare=0.8)

    def inner(u, w, s):
        low = 6.0 if u < 0.42 else s - 0.9
        return [(w - 0.2, s + 0.02, BAND), (w - 0.25, low, BAND), (w * 0.5, low + 0.08, GREEN_DECK), (0, low + 0.15, GREEN_DECK)]

    p = [h.build({"hull": HULL, "band": BAND, "boot": BOOT, "bottom": FOUL}, inner, (0.42,), stations=32, band=0.32, boot=0.6)]
    d = 6.1
    for k, (zb, zf, wb, wf) in enumerate([(-10, 33, 11.0, 7.6), (-7, 31, 10.4, 7.4), (0, 29.5, 9.6, 7.2), (5, 28, 8.8, 7.0)]):
        p += [tier(d + 2.8 * k, 2.8, zb, zf, wb, wf, 0.4, 1.6, 2.7, 0.8, 1.15, 0.0, 0.8, 0.62), plate(d + 2.8 * (k + 1), 0.16, zb - 1.6, zf + 0.6, wb + 0.7, wf + 0.7, 0.5, 1.8, 0.8)]
    y = d + 11.2
    p += bridge(y, 14, 26.5, 8.2, B / 2 + 0.4, 2.9)
    r = y + 3.1
    p += funnel(5.0, 7.0, 9.0, 4.0, y, BAND, TOP) + mast(20.0, r, r + 9.5, 0.4, 6) + [ball(1.3, (s * 5.0, r + 1.5, 17.5), WHITE) for s in SIDES]
    p += [cabin([(r, 18.4, 21.6, 1.5, 1.2, 0.2, 0.2), (r + 4.0, 19.2, 20.8, 0.8, 0.6, 0.1, 0.1)], [TOP], 1, 1, 1)]
    # The helideck over the stern on its legs, its circle and H; the hangar; two cranes forward of it.
    hz, hy = -38.0, d + 5.2
    p += [drum(10.5, 0.4, (0, hy, hz), GREEN_DECK, "Y", 32), tier(d, 6.4, -24.0, -11.5, 7.0, 7.0, 0.3, 0.3, 4.5, 0.9, 3.0, 0.0, 0.0, 1.2)]
    p += [pipe([(s * 6.5, d, hz + e * 5.5), (s * 7.0, hy, hz + e * 6.0)], 0.35, GREY, 6) for s in SIDES for e in SIDES]
    if full():
        p += [ring(5.6, 0.14, (0, hy + 0.2, hz), YELLOW, "Y", 40, 4), block((0.6, 0.06, 4.6), (1.5, hy + 0.2, hz), WHITE), block((0.6, 0.06, 4.6), (-1.5, hy + 0.2, hz), WHITE), block((3.0, 0.06, 0.6), (0, hy + 0.2, hz), WHITE), block((6.0, 4.8, 0.2), (0, d + 0.2, -24.08), GREY, 0.0)]
        p += [r for s in SIDES for r in rail(h.edge(0.01, 0.4, 14, 0.02, -0.4, s), 1.1, STEEL, 1, 0.05)]
    for s in SIDES:
        p += [drum(0.8, 5.0, (s * 9.2, d + 2.5, -18), YELLOW, "Y", 10), block((2.0, 1.8, 2.4), (s * 9.2, d + 5.0, -18), YELLOW, 0.3), pipe([(s * 9.2, d + 6.4, -18.5), (s * 8.4, d + 9.4, -31)], 0.45, YELLOW, 4, 0.25)] + lifeboat(s * 11.6, d + 6.6, 3.5, 7.5) + lifeboat(s * 11.6, d + 6.6, 12.5, 7.5)
    p += windlass(h, 0.93, 1.2) + bollards(h, (0.04, 0.15, 0.3), 1.3)
    return finish("icebreaker", p, L, B, {"mast": [0, r + 9.5, 20], "port": [B / 2, y + 1, 24], "stern": [0, 7, -L / 2], "windows": [[s * (10.8 - 0.6 * k), d + 1.5 + 2.8 * k, z] for s in SIDES for k in (0, 2) for z in (4, 14, 24)][:11]})


def passenger():
    """A 200 m cruise ship: a tall raked bow, decks of balconies over a row of boats, a funnel with
    wings, the pool deck behind its glass."""
    L, B = 200.0, 29.0
    h = Hull(L, B, (9.5, 9.5, 14.5), 7.5, plan=(0.42, 0.93, 2.5), water=(0.42, 0.72, 1.7, 0.95), stem=(0.075, 0.0), keel=0.75, flare=1.0)

    def inner(u, w, s):
        low = 9.5 if u < 0.84 else s - 1.1
        return [(w - 0.2, s + 0.02, TOP), (w - 0.25, low, TOP), (w * 0.5, low + 0.05, GREEN_DECK), (0, low + 0.1, GREEN_DECK)]

    p = [h.build({"hull": HULL, "band": BAND, "boot": BOOT, "bottom": FOUL}, inner, (0.84,), stations=34, band=0.1, boot=0.7)] + bulb(h, 2.3, 13)
    d, high = 9.5, 2.9
    windows = []
    # Portholes along the hull: two rows.
    if full():
        for s in SIDES:
            for y in (4.2, 6.7):
                for k in range(44):
                    u = 0.1 + k * 0.0165
                    x, _, z = h.at(u, y, 0.0)
                    p.append(block((0.12, 0.7, 0.9), (s * x, y, z), GLASS, 0.0))
    # The promenade, set back with the boats hung over it; then the decks of cabins and balconies.
    p += [tier(d, high, -88, 55, 12.6, 8.5, 0.6, 3.0, 4.0, 1.5, 0.7, 0.0, 2.0, 0.35)]
    decks = 7
    for k in range(1, decks):
        y = d + high * k
        zb, zf = -90 + 3.2 * k, 58 - 2.6 * k
        w = B / 2 if k > 1 else 12.9
        wf = 10.0 - 0.35 * k
        if k < decks - 1:
            # Balconies: each cabin's window deep behind its own rail and dividers.
            p.append(tier(y, high, zb, zf, w, wf, 0.6, 3.5, 3.4, 1.95, 0.75, 0.7, 2.4, 0.13, 0.75))
        else:
            p.append(tier(y, high, zb, zf, w, wf, 0.6, 3.5, 4.4, 1.7, 0.7, 0.9, 2.4, 0.12, 0.06))
        p.append(plate(y + 0.06, 0.16, zb - 1.4, zf + 0.5, w + 0.12, wf + 0.3, 0.8, 3.6, 2.4, TOP, TEAK))
        if k in (2, 4):
            windows += [[s * (w + 0.1), y + 1.6, zb + 14 + 32 * j] for s in SIDES for j in range(2 if k == 4 else 3)]
    top = d + high * decks
    p += [plate(top + 0.1, 0.2, -70, 42, B / 2 + 0.1, 8.0, 0.8, 3.4, 2.2, TOP, TEAK)]
    p += bridge(d + high * 5, 38, 47.0, 9.5, B / 2 + 1.6, 2.8)
    # The top deck: glass screens round the pool, the forward house, the funnel with its wings.
    p += [tier(top, 2.8, 10, 36, 11.0, 7.0, 0.6, 3.0, 2.6, 1.5, 0.7, 0.8, 1.6, 0.12), plate(top + 2.9, 0.16, 8, 37, 11.6, 7.6, 0.8, 3.2, 1.6), tier(top, 3.0, -62, -26, 11.0, 11.0, 0.6, 0.6, 2.6, 1.5, 0.8, 0.0, 0.0, 0.12), plate(top + 3.1, 0.16, -64, -24, 11.8, 11.8, 0.8, 0.8)]
    p += funnel(8.0, 13.0, 11.5, -48.0, top + 3.0, BAND, RED)
    if full():
        for s in SIDES:
            p.append(sheet([[(s * 14.2, top + 0.1, -22 + 3.1 * k) for k in range(11)], [(s * 14.2, top + 1.7, -22 + 3.1 * k) for k in range(11)]], SCREEN, 0.05))
            p += [block((0.75, 0.35, 1.9), (s * x, top + 0.1, -20 + 2.6 * k), COVER if (k + int(x)) % 3 else CUSHION, 0.05) for x in (6.6, 8.4, 10.2) for k in range(10)]
        p += [block((7.4, 0.35, 13), (0, top + 0.1, -8), WHITE, 1.2), block((6.4, 0.37, 12), (0, top + 0.1, -8), mat("pool", 0x2f9fbf, 0.08), 1.0), block((9, 0.12, 7), (0, top + 3.1, 22), mat("court", 0x3c7d6a, 0.8), 0.2)]
        p += [r for s in SIDES for r in rail([(s * 11.5, top + 3.1, -63 + 4.8 * k) for k in range(9)] , 1.1, STEEL, 1, 0.05)]
        p += [pipe([(5.5, top + 3.1, -28), (5.5, top + 9, -28), (3.2, top + 9.3, -25), (3.4, top + 7.6, -20), (6.0, top + 6.0, -19), (6.2, top + 4.0, -23), (4.0, top + 1.2, -18)], 0.6, YELLOW, 8)]
    for s in SIDES:
        for k in range(8):
            p += lifeboat(s * (B / 2 - 0.5), d + 3.4, -62 + 13.0 * k, 9.0)
    p += mast(30.0, top + 2.9, top + 13, 0.45, 7) + [ball(1.7, (s * 5.0, top + 4.6, 26), WHITE) for s in SIDES] + [ball(1.4, (s * 4.5, top + 4.4, -32), WHITE) for s in SIDES]
    p += windlass(h, 0.93, 1.3)
    return finish("passenger", p, L, B, {"mast": [0, top + 13, 30], "port": [B / 2 + 1.6, d + high * 5 + 1, 46], "stern": [0, d + 2, -L / 2], "windows": windows[:11]})


SMALL = [runabout, rib, pleasure, yacht, sailing, sailing_up, fishing]
KINDS = SMALL + [tug, pilot, ferry, fast, work, navy, icebreaker, cargo, tanker, passenger]
nodes = []
for build in KINDS:
    if ONLY and build.__name__ not in ONLY:
        continue
    for full_model in (True, False):
        State.detail = full_model
        o = build()
        if not full_model:
            o.name = o.data.name = o.name.split(".")[0] + "-far"
        if os.environ.get("AO", "1") != "0":
            # Shade baked into its creases, reaching as far as suits its size. (No floor: the sea's flat.)
            bake_ao([o], samples=48 if full_model else 24, floor=0.45, distance=max(0.7, o["length"] * 0.035), ground=False)
        print(f"{o.name}: {tris(o)} triangles", flush=True)
        nodes.append(o)
small = {build.__name__.replace("_", "-") for build in SMALL}
for file, some in ("boats", [o for o in nodes if o.name.removesuffix("-far") in small]), ("ships", [o for o in nodes if o.name.removesuffix("-far") not in small]):
    if some:
        export(os.path.join(OUT, f"{file}.glb"), some, extras=True)

if os.environ.get("PREVIEW"):
    cam = studio()
    for o in nodes:
        o.hide_render = True
    for o in nodes:
        o.hide_render = False
        L = o["length"]
        shoot(cam, os.path.join(OUT, f"{o.name}.png"), (L * 0.75, L * 0.38, L * 0.85), (0, L * 0.07, 0), lens=42)
        o.hide_render = True

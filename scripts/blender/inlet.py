"""Burrard Inlet's shore for City Drive: Port Moody's long timber pier, its sulphur ridges and tanker, the tankers at Westridge and the A-frame maritime museum at Kitsilano.
  python inlet.py OUT id...    ( one id a run; x east, z south of each model's spot in icon-places.js, heading 90; metres )
Shapes from OpenStreetMap; photos looked at only. No names or logos."""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from bcferries import unit  # noqa: E402
from deltaport import beam, house, hull, slab  # noqa: E402
from deltaport import paints as port_paints  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import Kit  # noqa: E402

PIER = [(-2.6, -69.2), (7.8, -21.5), (11.5, -22.3), (14.6, -19.2), (15.3, -15.7), (13.8, -11.6), (10.1, -10.7), (13.2, 59.4), (13.5, 69.5), (8.9, 69.6), (8.6, 59.3), (5.6, 1.1), (1.6, 1.3), (1.4, -3.2), (5.5, -3.4), (5.3, -10.5),
        (-7.2, -68.2), (-10.5, -67.4), (-12.1, -74.7), (-10.2, -77.8), (-4.0, -79.2), (-1.0, -77.2), (0.6, -69.9)]


def moody_pier():
    """The pier in the park: weathered planks on timber piles, a railing all round, twin lamps down the middle, benches and flower tubs."""
    k = Kit()
    p = {"plank": mat("in_plank", 0x8F8270, 0.95), "wood": mat("in_wood", 0x6E5F4C, 0.95), "pile": mat("in_pile", 0x3F362B, 0.97), "iron": mat("in_iron", 0x2C3A55, 0.5, 0.5),
         "lamp": mat("in_lamp", 0xF3EBC9, 0.3), "tub": mat("in_tub", 0x23262A, 0.7), "leaf": mat("in_leaf", 0x46663A, 0.9), "bloom": mat("in_bloom", 0xD9667E, 0.8)}
    deck = 2.4
    k.poly(p["plank"], *[(x, deck, z) for x, z in PIER])
    ring = PIER + [PIER[0]]
    for (ax, az), (bx, bz) in zip(ring, ring[1:]):
        k.poly(p["wood"], (ax, deck - 0.5, az), (ax, deck, az), (bx, deck, bz), (bx, deck - 0.5, bz))
        long = math.hypot(bx - ax, bz - az)
        n = max(1, round(long / 2.6))
        for i in range(n + 1):
            x, z = ax + (bx - ax) * i / n, az + (bz - az) * i / n
            beam(k, p["wood"], (x, deck, z), (x, deck + 1.15, z), 0.13)
            if i % 2 == 0:
                beam(k, p["pile"], (x, -2.0, z), (x, deck - 0.1, z), 0.24, 6)
        for y in (deck + 0.55, deck + 1.1):
            beam(k, p["wood"], (ax, y, az), (bx, y, bz), 0.09)
    for x, z in ((10.9, 48.0), (8.6, 17.0), (1.8, -28.0), (-4.6, -60.0)):
        beam(k, p["iron"], (x, deck, z), (x, deck + 4.6, z), 0.11, 6)
        beam(k, p["iron"], (x - 0.8, deck + 4.2, z), (x + 0.8, deck + 4.2, z), 0.06)
        for dx in (-0.8, 0.8):
            k.ball(p["lamp"], 0.24, (x + dx, deck + 3.85, z), (1, 1.2, 1), 8, 5)
    for x, z in ((10.6, 36.0), (7.6, 8.0), (3.6, -18.0), (-2.6, -48.0), (-5.6, -74.0)):
        k.box(p["tub"], (1.0, 0.7, 1.0), (x, deck, z))
        k.ball(p["leaf"], 0.5, (x, deck + 0.8, z), (1, 0.6, 1), 8, 4)
        for dx, dz in ((0.22, 0.1), (-0.2, 0.18), (0.0, -0.22)):
            k.ball(p["bloom"], 0.13, (x + dx, deck + 1.08, z + dz), (1, 1, 1), 6, 4)
    for x, z in ((-8.8, -72.0), (-1.8, -74.6), (11.8, -15.6)):
        for dy, dz in ((0.45, 0.0), (0.85, 0.28)):
            k.box(p["wood"], (2.0, 0.12, 0.45 if dz == 0 else 0.1), (x, deck + dy, z + dz))
        for dx in (-0.85, 0.85):
            k.box(p["iron"], (0.1, 0.45, 0.4), (x + dx, deck, z))
    return k.node("moody-pier", 2.0, ground=False)


def sulphur():
    """Two long ridges of yellow sulphur beside the tracks, with the reclaimer that rides between them. Origin: 49.2840, -122.8640."""
    k, roll = Kit(), random.Random(12)
    p = {"a": mat("ns_sulphur", 0xF2CB12, 0.9), "b": mat("ns_sulphur2", 0xEDC40F, 0.92), "c": mat("ns_sulphur3", 0xF7D11F, 0.88), "steel": mat("ns_steel", 0x6E767C, 0.55, 0.5),
         "leg": mat("ns_leg", 0x8D9499, 0.6, 0.4)}
    n = 34
    for mid, z0, z1, high in ((-53.0, -155.0, 222.0, 15.0), (3.0, -155.0, 225.0, 12.5)):
        rows = []
        for i in range(n + 1):
            z = z0 + (z1 - z0) * i / n
            top = high * (0.2 + 0.8 * min(1.0, i / 4, (n - i) / 4)) * roll.uniform(0.86, 1.1)
            half = 19.0 * (0.55 + 0.45 * min(1.0, i / 4, (n - i) / 4))
            rows.append([(mid + half * w, top * h + 0.1, z) for w, h in ((-1.0, 0.0), (-0.66, 0.4), (-0.3, 0.76), (-0.04, 1.0), (0.04, 1.0), (0.3, 0.75), (0.66, 0.39), (1.0, 0.0))])
        for i, (a, b) in enumerate(zip(rows, rows[1:])):
            for j in range(7):
                m = p["c" if (i * 3 + j) % 7 == 0 else "b" if (i + j * 2) % 5 == 0 else "a"]
                k.poly(m, a[j], b[j], b[j + 1], a[j + 1])
        k.poly(p["a"], *rows[0])
        k.poly(p["a"], *rows[-1][::-1])
    for x in (-27.0, -23.0):
        beam(k, p["steel"], (x, 0.3, -170.0), (x, 0.3, 235.0), 0.2)
    for dx in (-3.5, 3.5):
        for dz in (-5.0, 5.0):
            beam(k, p["leg"], (-25.0 + dx, 0.0, 40.0 + dz), (-25.0 + dx * 0.5, 13.0, 40.0 + dz * 0.5), 0.5)
    k.box(p["a"], (6.0, 4.0, 7.0), (-25.0, 13.0, 40.0))
    for tip in ((-55.0, 19.0, 18.0), (2.0, 17.0, 70.0)):
        beam(k, p["steel"], (-25.0, 16.0, 40.0), tip, 1.0)
        beam(k, p["steel"], (-25.0, 24.0, 40.0), tip, 0.2)
    beam(k, p["leg"], (-25.0, 16.0, 40.0), (-25.0, 24.0, 40.0), 0.5)
    return k.node("moody-sulphur", 4.0, ground=False)


def tanker(k, p, c, u, long, wide, deck=10.0):
    """A tanker: black sides over a red bottom, a red deck with its pipes down the middle, a hose crane amidships, the house aft."""
    v = (-u[1], u[0])

    def q(a, b):
        return (c[0] + u[0] * a + v[0] * b, c[1] + u[1] * a + v[1] * b)
    hull(k, p, c, u, long, wide, deck, p["black"])
    slab(k, p["bottom"], q(long * 0.03, 0), u, long * 0.36, wide * 0.44, deck, deck + 0.25, True)
    for b in (-2.6, -1.0, 1.0, 2.6):
        a0, a1 = q(-long * 0.3, b), q(long * 0.36, b)
        beam(k, p["steel"], (a0[0], deck + 1.6, a0[1]), (a1[0], deck + 1.6, a1[1]), 0.45)
    for i in range(9):
        slab(k, p["white"], q(-long * 0.28 + i * long * 0.078, 0), u, 0.6, 4.0, deck, deck + 1.3, True)
    slab(k, p["white"], q(long * 0.02, 0), u, 7.0, wide * 0.47, deck + 2.0, deck + 3.0, True)
    for b in (-wide * 0.2, wide * 0.2):
        x, z = q(long * 0.02, b)
        beam(k, p["stacker"], (x, deck, z), (x, deck + 14.0, z), 0.9, 6)
        tx, tz = q(long * 0.02 + 9.0, b * 2.1)
        beam(k, p["stacker"], (x, deck + 13.0, z), (tx, deck + 8.0, tz), 0.5)
    house(k, p, q(-long * 0.39, 0), u, wide, deck, 14.0)
    x, z = q(-long * 0.45, 0)
    slab(k, p["bottom"], (x, z), u, 3.0, 2.6, deck, deck + 20.0, True)
    fx, fz = q(long * 0.46, 0)
    beam(k, p["white"], (fx, deck, fz), (fx, deck + 11.0, fz), 0.3)


def moody_tanker():
    """One at the sulphur and liquids berth. Origin: 49.289353, -122.866967."""
    k, p = Kit(), port_paints()
    tanker(k, p, (0.0, 0.0), unit(0.63, 0.777), 175.0, 29.0, 8.5)
    return k.node("moody-tanker", 4.0, ground=False)


def westridge():
    """The oil terminal under the hill: two big tankers at its berths, either side of the loading platform. Origin: 49.2905, -122.9550."""
    k, p = Kit(), port_paints()
    u = unit(0.966, 0.258)
    n = (0.258, -0.966)
    c = (-12.0, -132.0)
    for off, shift in ((56.0, -18.0), (-56.0, -6.0)):
        tanker(k, p, (c[0] + n[0] * off + u[0] * shift, c[1] + n[1] * off + u[1] * shift), u, 228.0, 40.0, 11.0)
    for a in (-6.0, 6.0):                                                                     # the loading arms standing up off the platform
        for side in (-1.0, 1.0):
            x, z = c[0] + u[0] * a + n[0] * 17 * side, c[1] + u[1] * a + n[1] * 17 * side
            beam(k, p["white"], (x, 3.0, z), (x, 19.0, z), 0.8, 6)
            beam(k, p["white"], (x, 19.0, z), (x + n[0] * 22 * side, 14.0, z + n[1] * 22 * side), 0.45)
    return k.node("westridge-tankers", 5.0, ground=False)


def museum():
    """The maritime museum on the point: a great A of weathered shingle over the schooner inside, glass in both ends, a low wing to the west."""
    k = Kit()
    p = {"shingle": mat("in_shingle", 0x8A8070, 0.97), "shingle2": mat("in_shingle2", 0x7A7163, 0.97), "trim": mat("in_trim", 0xC8AE84, 0.8), "glass": mat("in_glass", 0x6F95A8, 0.15, 0.5),
         "bar": mat("in_bar", 0xD9DBD8, 0.6), "base": mat("in_base", 0xA8ABA6, 0.9), "wall": mat("in_wall", 0x7FA8A4, 0.8), "roof": mat("in_roof", 0x55595C, 0.9)}
    half, high, end = 9.6, 20.0, 19.0

    def at(t):                                                                                # the slope's x and y, t from the foot (0) to the ridge (1)
        return half * (1 - t), 1.6 + (high - 1.6) * t
    for side in (-1.0, 1.0):
        for i in range(14):
            (x0, y0), (x1, y1) = at(i / 14), at((i + 1) / 14)
            m = p["glass" if side < 0 and i >= 10 else "shingle2" if i % 2 else "shingle"]
            k.poly(m, (side * x0, y0, -end), (side * x0, y0, end), (side * x1, y1, end), (side * x1, y1, -end))
        for z in (-end, end):
            (x0, y0), (x1, y1) = at(0), at(1)
            beam(k, p["trim"], (side * x0, y0, z), (side * x1, y1, z), 0.55)
    beam(k, p["trim"], (0, high, -end), (0, high, end), 0.4)
    for z in (-end + 2.4, end - 2.4):
        (x0, y0) = at(0)
        k.poly(p["glass"], (-x0, y0, z), (x0, y0, z), (0.0, high - 0.6, z))
        face = z + (0.15 if z > 0 else -0.15)
        for i in range(-3, 4):
            x = i * 2.35
            beam(k, p["bar"], (x, y0, face), (x * 0.3, y0 + (high - y0) * (1 - abs(x) / half) if i else high - 1.0, face), 0.12)
        for t in (0.25, 0.5):
            x, y = at(t)
            beam(k, p["bar"], (-x, y, face), (x, y, face), 0.14)
        for x in (-3.4, 3.4):
            beam(k, p["trim"], (x * 2.3, 1.6, z + (1.8 if z > 0 else -1.8)), (0.0, high - 2.0, face), 0.3)
    k.box(p["base"], (half * 2 + 1.0, 1.6, end * 2 - 2.0), (0.0, 0.0, 0.0))
    k.box(p["wall"], (43.0, 4.2, 20.0), (-41.0, 0.0, 5.0))
    k.box(p["roof"], (44.0, 0.5, 21.0), (-41.0, 4.2, 5.0))
    for i in range(12):
        for z in (15.06, -5.06):
            k.box(p["glass"], (2.2, 2.0, 0.1), (-60.0 + i * 3.45, 1.2, z))
    return k.node("maritime-museum", 4.0, ground=False)


BUILD = {"moody-pier": moody_pier, "moody-sulphur": sulphur, "moody-tanker": moody_tanker, "westridge-tankers": westridge, "maritime-museum": museum}


if __name__ == "__main__":
    out = sys.argv[1]
    for name in sys.argv[2:]:
        reset()
        export(os.path.join(out, f"{name}.glb"), [BUILD[name]()])

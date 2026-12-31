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
from dockparts import beam, slab  # noqa: E402
from dockparts import paints as port_paints  # noqa: E402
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


# Westridge's docks as the map has them: the long pier's outline, where it's a road on piles ( its middle line, how wide ), and the blocks a ship leans on or ties to.
WESTRIDGE = [(128, 40), (190, -153), (201, -163), (302, -187), (304, -179), (325, -173), (337, -212), (306, -221), (300, -199), (296, -195), (185, -168), (156, -80), (10, -127), (17, -148), (-18, -159), (-34, -106),
             (0, -96), (6, -116), (153, -69), (116, 45)]
LEAN = [(23, -139), (40, -134), (28, -96), (11, -101), (-43, -119), (-61, -124), (-32, -156), (-48, -162)]
TIE = [(-97, -157), (-130, -168), (-163, -178)]


def loading(k, p, c, u, n, sides, y):
    """A platform where a ship takes on oil: its row of jointed arms at each side a ship lies, the pipes they stand on, a gangway tower, a small control house and lights on masts."""
    def q(a, b):
        return (c[0] + u[0] * a + n[0] * b, c[1] + u[1] * a + n[1] * b)

    def bar(m, a, b, r, sides=6):
        (x0, z0), (x1, z1) = q(a[0], a[2]), q(b[0], b[2])
        beam(k, m, (x0, a[1], z0), (x1, b[1], z1), r, sides)
    for side in sides:
        for i in range(4):
            s, e = -7.5 + i * 5.0, side * 21.0
            bar(p["arm"], (s, y, e), (s, y + 8.5, e), 0.55)                                    # the riser
            bar(p["arm"], (s, y + 8.5, e), (s, y + 21.0, e - side * 4.5), 0.42)                # the inner arm, leaning back
            bar(p["arm"], (s, y + 21.0, e - side * 4.5), (s, y + 10.0, e + side * 7.0), 0.36)  # the outer arm, down over the ship's rail
            slab(k, p["steel"], q(s, e - side * 7.0), u, 0.9, 1.3, y + 9.0, y + 11.5, True)    # its counterweight
            bar(p["arm"], (s, y + 8.5, e), (s, y + 10.2, e - side * 7.0), 0.3)
            bar(p["pipe"], (s, y + 0.8, e), (s, y + 0.8, side * 6.0), 0.4)
        for t in (-13.6, -11.4):                                                               # the gangway's tower, its stairs and its bridge
            for b in (16.0, 20.0):
                bar(p["steel"], (t, y, side * b), (t, y + 13.0, side * b), 0.2, 4)
        for j in range(4):
            slab(k, p["steel"], q(-12.5, side * 18.0), u, 1.5, 2.4, y + 3.0 + j * 3.2, y + 3.2 + j * 3.2, True)
        bar(p["white"], (-12.5, y + 12.0, side * 19.0), (-12.5, y + 8.5, side * 29.0), 0.5, 4)
    slab(k, p["white"], q(9.0, 0.0), u, 4.0, 3.2, y, y + 4.2)
    slab(k, p["glass"], q(9.0, 0.0), u, 4.06, 3.26, y + 2.0, y + 3.2)
    slab(k, p["steel"], q(9.0, 0.0), u, 4.4, 3.6, y + 4.2, y + 4.5, True)
    for a, b in ((-15.0, -12.0), (15.0, 12.0)):
        bar(p["steel"], (a, y, b), (a, y + 17.0, b), 0.22)
        slab(k, p["lamp"], q(a, b), u, 1.1, 0.5, y + 16.8, y + 17.3, True)


def westridge():
    """The oil terminal under the hill: a long pier out from the shore with its pipes, two loading platforms, and the blocks ships tie to with footbridges between ( its tankers are tankship.py's ). Origin: 49.2905, -122.9550."""
    k, p = Kit(), port_paints()
    p |= {"dock": mat("in_dock", 0xA9A9A3, 0.95), "edge": mat("in_edge", 0x8B8C88, 0.95), "pile": mat("in_steelpile", 0x4B4F50, 0.8), "pipe": mat("in_pipe", 0xC9CCCB, 0.45, 0.3), "arm": mat("in_arm", 0xE9EAE6, 0.6),
          "fender": mat("in_fender", 0x17191B, 0.9), "rail": mat("in_rail", 0xD8B63A, 0.7), "lamp": mat("in_wlamp", 0xF3EBC9, 0.3)}
    y = 5.2
    k.poly(p["dock"], *[(x, y, z) for x, z in (WESTRIDGE if sum(ax * bz - bx * az for (ax, az), (bx, bz) in zip(WESTRIDGE, WESTRIDGE[1:] + WESTRIDGE[:1])) < 0 else WESTRIDGE[::-1])])
    for (ax, az), (bx, bz) in zip(WESTRIDGE, WESTRIDGE[1:] + WESTRIDGE[:1]):
        k.poly(p["edge"], (ax, y - 1.3, az), (ax, y, az), (bx, y, bz), (bx, y - 1.3, bz))
        k.poly(p["edge"], (bx, y - 1.3, bz), (bx, y, bz), (ax, y, az), (ax, y - 1.3, az))
        for up in (0.6, 1.1):
            beam(k, p["rail"], (ax, y + up, az), (bx, y + up, bz), 0.06, 3)
        n = max(1, round(math.hypot(bx - ax, bz - az) / 13.0))
        ox, oz = (bz - az), -(bx - ax)
        ll = math.hypot(ox, oz)
        for i in range(n):
            t = (i + 0.5) / n
            x, z = ax + (bx - ax) * t, az + (bz - az) * t
            for s in (1, -1):                                                                  # a pile just inside the edge, whichever side that is
                px, pz = x + ox / ll * 1.4 * s, z + oz / ll * 1.4 * s
                if inside(px, pz, WESTRIDGE):
                    beam(k, p["pile"], (px, -4.0, pz), (px, y - 1.0, pz), 0.55, 6)
    # the pipes: up the pier from the shore, out to each platform, on low sleepers
    for line in ([(121.0, 38.0), (153.0, -72.0), (8.0, -120.0)], [(156.5, -76.0), (188.5, -160.5), (302.0, -191.5)]):
        for (ax, az), (bx, bz) in zip(line, line[1:]):
            ll = math.hypot(bx - ax, bz - az)
            nx, nz = -(bz - az) / ll, (bx - ax) / ll
            for off, r in ((-1.7, 0.42), (-0.6, 0.42), (0.4, 0.3), (1.2, 0.22)):
                beam(k, p["pipe"], (ax + nx * off, y + 1.1, az + nz * off), (bx + nx * off, y + 1.1, bz + nz * off), r, 6)
            for i in range(int(ll / 9.0)):
                t = (i + 0.5) * 9.0 / ll
                x, z = ax + (bx - ax) * t, az + (bz - az) * t
                slab(k, p["edge"], (x, z), (nx, nz), 2.4, 0.25, y, y + 0.75)
    u = unit(0.956, 0.294)
    n = (u[1], -u[0])
    c, e = (-9.0, -127.5), (318.5, -197.0)
    loading(k, p, c, u, n, (-1, 1), y)
    loading(k, p, e, u, n, (1,), y)
    ahead = [(e[0] + u[0] * a + n[0] * 14.0, e[1] + u[1] * a + n[1] * 14.0) for a in (-62.0, -40.0, 40.0, 62.0)]
    for x, z in LEAN + TIE + ahead:
        slab(k, p["dock"], (x, z), u, 5.6, 5.6, y - 2.2, y, True)
        for a in (-1, 1):
            for b in (-1, 1):
                px, pz = x + u[0] * a * 4 + n[0] * b * 4, z + u[1] * a * 4 + n[1] * b * 4
                beam(k, p["pile"], (px, -4.0, pz), (px + (px - x) * -0.12, y - 2.0, pz + (pz - z) * -0.12), 0.6, 6)
        slab(k, p["steel"], (x, z), u, 0.9, 0.9, y, y + 1.3)                                   # the hook the lines go to
        if (x, z) not in TIE:                                                                  # and the pad the ship leans on
            far = c if x < 100 else e
            side = 1 if (x - far[0]) * n[0] + (z - far[1]) * n[1] > 0 else -1
            fx, fz = x + n[0] * side * 6.4, z + n[1] * side * 6.4
            slab(k, p["fender"], (fx, fz), u, 2.4, 0.7, y - 3.9, y + 1.6, True)
    walks = [((-22, -152), LEAN[6]), (LEAN[6], LEAN[7]), (LEAN[7], TIE[0]), (TIE[0], TIE[1]), (TIE[1], TIE[2]), ((-28, -112), LEAN[4]), (LEAN[4], LEAN[5]), ((12, -143), LEAN[0]), (LEAN[0], LEAN[1]),
             ((2, -106), LEAN[3]), (LEAN[3], LEAN[2]), ((304, -208), ahead[1]), (ahead[1], ahead[0]), ((333, -199), ahead[2]), (ahead[2], ahead[3])]
    for (ax, az), (bx, bz) in walks:                                                           # footbridges from block to block
        ll = math.hypot(bx - ax, bz - az)
        w = ((bx - ax) / ll, (bz - az) / ll)
        mid = ((ax + bx) / 2, (az + bz) / 2)
        slab(k, p["steel"], mid, w, ll / 2, 0.7, y - 0.5, y - 0.1, True)
        for s in (-0.7, 0.7):
            q0, q1 = (ax - w[1] * s, az + w[0] * s), (bx - w[1] * s, bz + w[0] * s)
            beam(k, p["rail"], (q0[0], y + 1.0, q0[1]), (q1[0], y + 1.0, q1[1]), 0.08, 3)
            m = max(2, round(ll / 4.0))
            for i in range(m):
                t0, t1 = i / m, (i + 1) / m
                beam(k, p["steel"], (q0[0] + (q1[0] - q0[0]) * t0, y - 0.3 if i % 2 else y + 1.0, q0[1] + (q1[1] - q0[1]) * t0), (q0[0] + (q1[0] - q0[0]) * t1, y + 1.0 if i % 2 else y - 0.3, q0[1] + (q1[1] - q0[1]) * t1), 0.07, 3)
    return k.node("westridge-tankers", 5.0, ground=False)


def inside(x, z, ring):
    hit = False
    for (ax, az), (bx, bz) in zip(ring, ring[1:] + ring[:1]):
        if (az > z) != (bz > z) and x < (bx - ax) * (z - az) / (bz - az) + ax:
            hit = not hit
    return hit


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


BUILD = {"moody-pier": moody_pier, "moody-sulphur": sulphur, "westridge-tankers": westridge, "maritime-museum": museum}


if __name__ == "__main__":
    out = sys.argv[1]
    for name in sys.argv[2:]:
        reset()
        export(os.path.join(out, f"{name}.glb"), [BUILD[name]()])

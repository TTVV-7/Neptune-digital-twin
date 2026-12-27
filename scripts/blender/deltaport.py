"""Roberts Bank's port for City Drive: the coal terminal's heaps, and its berth out in the sea (the container yard beside it is portstacks.py's).
  python deltaport.py OUT id...    ( one id a run; x east, z south of 49.0215, -123.1590; metres; icon-places.js with heading 90 )
Shapes from the mapped quays, stacking areas and coal yards (OpenStreetMap); photos looked at only. No names or logos."""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from lib import export, mat, reset  # noqa: E402
from mason import Kit  # noqa: E402

T, N = (0.522, -0.853), (0.853, 0.522)                                                       # along the quay (to the north-east), and out to sea


def at(t, n):
    return (T[0] * t + N[0] * n, T[1] * t + N[1] * n)


def paints():
    return {
        "c_red": mat("dp_c_red", 0x9A3B2E, 0.8), "c_blue": mat("dp_c_blue", 0x2D5C87, 0.8), "c_green": mat("dp_c_green", 0x3B7257, 0.8), "c_orange": mat("dp_c_orange", 0xC4662B, 0.8),
        "c_white": mat("dp_c_white", 0xD9D9D4, 0.8), "c_grey": mat("dp_c_grey", 0x767D84, 0.8), "c_navy": mat("dp_c_navy", 0x1F2C45, 0.8), "c_rust": mat("dp_c_rust", 0x7C4B36, 0.85),
        "crane": mat("dp_crane", 0xE4E6E8, 0.6), "crane_red": mat("dp_crane_red", 0xB23A2C, 0.6), "steel": mat("dp_steel", 0x4A5056, 0.5, 0.5), "glass": mat("dp_glass", 0x2A3A44, 0.25, 0.4),
        "coal": mat("dp_coal", 0x151517, 0.95), "coal2": mat("dp_coal2", 0x222226, 0.9), "stacker": mat("dp_stacker", 0xC99A2E, 0.7), "hull": mat("dp_hull", 0x1B2736, 0.6),
        "black": mat("dp_black", 0x16181A, 0.6), "bottom": mat("dp_bottom", 0x8E2B23, 0.7), "deck": mat("dp_deck", 0x8A8D8C, 0.9), "white": mat("dp_white", 0xECEDEA, 0.7),
    }


def slab(k, m, c, u, half_u, half_v, y0, y1, bottom=False):
    """A box centred on c, its sides along u and across it."""
    v = (-u[1], u[0])
    ring = [(c[0] + u[0] * a * half_u + v[0] * b * half_v, c[1] + u[1] * a * half_u + v[1] * b * half_v) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for i in range(4):
        (ax, az), (bx, bz) = ring[i], ring[(i + 1) % 4]
        k.poly(m, (ax, y0, az), (ax, y1, az), (bx, y1, bz), (bx, y0, bz))
    k.poly(m, *[(x, y1, z) for x, z in ring[::-1]])
    if bottom:
        k.poly(m, *[(x, y0, z) for x, z in ring])


def beam(k, m, a, b, r=0.6, sides=4):
    k.pipe(m, [a, b], r, sides)


PILES = [[(-771, 299), (-702, 189), (-689, 174), (106, 668), (66, 709), (25, 774), (-12, 762)],
         [(-21, 820), (-37, 787), (-90, 746), (-744, 343), (-756, 357), (-741, 432), (-674, 477), (-219, 771), (-84, 828), (-40, 828)],
         [(115, 655), (135, 613), (107, 540), (42, 483), (-543, 117), (-682, 130), (-597, 210), (-44, 555), (106, 650)]]


def coal():
    """Three long heaps with ridged tops, and the stacker-reclaimers on their rails between them."""
    k, p, roll = Kit(), paints(), random.Random(9)
    u = (0.85, 0.526)
    v = (-u[1], u[0])
    for ring in PILES:
        sv = [(x * u[0] + z * u[1], x * v[0] + z * v[1]) for x, z in ring]
        s0, s1 = min(s for s, _ in sv), max(s for s, _ in sv)
        rows = []
        steps = 34
        for i in range(steps + 1):
            s = s0 + 4 + (s1 - s0 - 8) * i / steps
            cuts = []
            for j in range(len(sv)):
                (a, c), (b, d) = sv[j], sv[(j + 1) % len(sv)]
                if (a - s) * (b - s) < 0:
                    cuts.append(c + (d - c) * (s - a) / (b - a))
            if len(cuts) < 2:
                continue
            lo, hi = min(cuts), max(cuts)
            mid, half = (lo + hi) / 2, (hi - lo) / 2
            top = min(15.0, half * 0.55) * (0.55 + 0.45 * min(1, i / 3, (steps - i) / 3)) * roll.uniform(0.8, 1.12)
            row = []
            for w, h in ((-1.0, 0.0), (-0.55, 0.62), (-0.08, 1.0), (0.12, 0.94), (0.55, 0.6), (1.0, 0.0)):
                t = mid + w * half
                row.append((u[0] * s + v[0] * t, top * h, u[1] * s + v[1] * t))
            rows.append(row)
        for a, b in zip(rows, rows[1:]):
            for j in range(5):
                k.poly(p["coal" if (j + len(a)) % 2 == 0 else "coal2"], a[j], a[j + 1], b[j + 1], b[j])
        for row, flip in ((rows[0], False), (rows[-1], True)):
            k.poly(p["coal"], *(row[::-1] if flip else row))
    for s, t in ((-380, 395), (-90, 385), (-460, 500), (-150, 505), (40, 500)):
        c = (u[0] * s + v[0] * t, u[1] * s + v[1] * t)
        slab(k, p["stacker"], c, u, 7.0, 6.0, 0.0, 3.2)
        slab(k, p["stacker"], c, u, 3.0, 3.0, 3.2, 14.0)
        side = 1 if t < 450 else -1
        tip = (c[0] + u[0] * 22 + v[0] * side * 34, 13.0, c[1] + u[1] * 22 + v[1] * side * 34)
        back = (c[0] - u[0] * 8 - v[0] * side * 15, 15.0, c[1] - u[1] * 8 - v[1] * side * 15)
        beam(k, p["stacker"], (c[0], 13.0, c[1]), tip, 1.3)
        beam(k, p["stacker"], (c[0], 13.0, c[1]), back, 1.1)
        slab(k, p["steel"], (back[0], back[2]), u, 3.5, 3.0, 12.0, 17.0, True)
        beam(k, p["stacker"], (c[0], 14.0, c[1]), (c[0], 26.0, c[1]), 0.6)
        for end in (tip, back):
            beam(k, p["steel"], (c[0], 26.0, c[1]), end, 0.2)
        k.ball(p["steel"], 3.6, tip, (1, 1, 1), 10, 6)
    return k.node("deltaport-coal", 4.0, ground=False)


def hull(k, p, c, u, long, beamw, deck, m):
    v = (-u[1], u[0])
    ring = [(-0.5, -0.42), (-0.47, -0.5), (0.34, -0.5), (0.45, -0.3), (0.5, 0.0), (0.45, 0.3), (0.34, 0.5), (-0.47, 0.5), (-0.5, 0.42)]
    pts = [(c[0] + u[0] * a * long + v[0] * b * beamw, c[1] + u[1] * a * long + v[1] * b * beamw) for a, b in ring]
    for i in range(len(pts)):
        (ax, az), (bx, bz) = pts[i], pts[(i + 1) % len(pts)]
        k.poly(p["bottom"], (ax, -1.0, az), (ax, 2.6, az), (bx, 2.6, bz), (bx, -1.0, bz))
        k.poly(m, (ax, 2.6, az), (ax, deck, az), (bx, deck, bz), (bx, 2.6, bz))
    k.poly(p["deck"], *[(x, deck, z) for x, z in pts[::-1]])


def house(k, p, c, u, beamw, deck, high):
    """The white superstructure aft, with its bridge wings and funnel."""
    slab(k, p["white"], c, u, 8.0, beamw * 0.34, deck, deck + high)
    for y in range(int(deck) + 3, int(deck + high) - 1, 3):
        slab(k, p["glass"], c, u, 8.06, beamw * 0.34 + 0.06, y, y + 1.0)
    slab(k, p["white"], c, u, 3.5, beamw * 0.54, deck + high, deck + high + 3.0, True)
    slab(k, p["glass"], c, u, 3.56, beamw * 0.54 + 0.06, deck + high + 1.0, deck + high + 2.2)
    f = (c[0] - u[0] * 13, c[1] - u[1] * 13)
    slab(k, p["hull"], f, u, 3.5, 3.0, deck, deck + high + 5.0)


def bulk():
    k, p = Kit(), paints()
    # the coal berth: the pier out from the yard, its loader, and a bulk carrier alongside
    u = (0.95, 0.313)
    v = (-u[1], u[0])
    head = (-495.0, 1215.0)
    for a, b, wide in (((-12.0, 885.0), (-330.0, 1245.0), 6.0), ((-660.0, 1165.0), (-330.0, 1245.0), 8.0)):
        d = (b[0] - a[0], b[1] - a[1])
        long = math.hypot(*d)
        d = (d[0] / long, d[1] / long)
        slab(k, p["deck"], ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), d, long / 2, wide, 2.6, 3.8, True)
        s = 6.0
        while s < long:
            for side in (-wide + 1, wide - 1):
                q = (a[0] + d[0] * s - d[1] * side, a[1] + d[1] * s + d[0] * side)
                beam(k, p["steel"], (q[0], -3.0, q[1]), (q[0], 2.8, q[1]), 0.55)
            s += 14.0
    c = (head[0] + v[0] * 34, head[1] + v[1] * 34)
    hull(k, p, c, u, 250.0, 42.0, 9.5, p["black"])
    house(k, p, (c[0] - u[0] * 92, c[1] - u[1] * 92), u, 42.0, 9.5, 17.0)
    for i in range(7):
        q = (c[0] + u[0] * (-48 + i * 24), c[1] + u[1] * (-48 + i * 24))
        slab(k, p["bottom"], q, u, 8.5, 12.0, 9.5, 11.0)
    base = (head[0] + u[0] * 20, head[1] + u[1] * 20)
    slab(k, p["stacker"], base, u, 4.0, 4.0, 3.8, 30.0)
    tip = (base[0] + v[0] * 40 + u[0] * 6, 27.0, base[1] + v[1] * 40 + u[1] * 6)
    beam(k, p["stacker"], (base[0], 25.0, base[1]), tip, 1.4)
    beam(k, p["stacker"], (base[0], 28.0, base[1]), (base[0], 46.0, base[1]), 0.8)
    beam(k, p["steel"], (base[0], 46.0, base[1]), tip, 0.3)
    beam(k, p["stacker"], tip, (tip[0], 16.0, tip[2]), 0.9)
    return k.node("deltaport-bulk", 4.0, ground=False)


BUILD = {"deltaport-coal": coal, "deltaport-bulk": bulk}


if __name__ == "__main__":
    out = sys.argv[1]
    for name in sys.argv[2:]:
        reset()
        export(os.path.join(out, f"{name}.glb"), [BUILD[name]()])

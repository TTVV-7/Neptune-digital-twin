"""SFU's Academic Quadrangle on Burnaby Mountain for City Drive (Arthur Erickson and Geoffrey Massey's, 1965): the square of
concrete floors with their rows of fins, held up on columns round its garden. Its corners are the open map's own.
  python burnaby.py OUT id...    ( one id a run; x east, z south, metres; icon-places.js, heading 90 )"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import wall  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import Kit  # noqa: E402
from paris import facing  # noqa: E402

# [ east, north ] m from the middle: round the outside, and round the garden
OUTER = [(-48.9, 80.7), (80.1, 49.9), (48.9, -80.8), (-80.1, -50.0)]
INNER = [(-39.2, 64.4), (64.2, 39.8), (39.2, -64.7), (-64.1, -40.1)]
LOW, TOP = 6.0, 14.2


def paints():
    return {"stone": mat("sfu_stone", 0xB9B6AC, 0.95), "deep": mat("sfu_deep", 0x8F8D86, 0.95), "glass": mat("sfu_glass", 0x26343D, 0.3, 0.4), "roof": mat("sfu_roof", 0x77787A, 0.95)}


def edges(ring, outward):
    """Each side of a ring: ( frame of the wall facing out of the floors, half its length )."""
    for i, (a, b) in enumerate(zip(ring, ring[1:] + ring[:1])):
        x0, z0, x1, z1 = a[0], -a[1], b[0], -b[1]
        L = math.hypot(x1 - x0, z1 - z0)
        nx, nz = (z1 - z0) / L, -(x1 - x0) / L
        mx, mz = (x0 + x1) / 2, (z0 + z1) / 2
        if (nx * mx + nz * mz > 0) != outward:
            nx, nz = -nx, -nz
        yield facing(mx, mz, nx, nz), L / 2


def quadrangle():
    k, p = Kit(), paints()
    for ring, outward in ((OUTER, True), (INNER, False)):
        for F, half in edges(ring, outward):
            wall(k, p["glass"], F, -half, half, LOW, TOP, -0.7, 8.0)
            for y, h, d in ((LOW - 0.5, 1.2, 0.35), (9.9, 0.5, 0.0), (TOP - 0.4, 0.9, 0.55)):      # the floors' edges
                wall(k, p["stone"], F, -half, half, y, y + h, d, 8.0)
                k.poly(p["stone"], F(-half, y + h, -0.7), F(half, y + h, -0.7), F(half, y + h, d), F(-half, y + h, d))
                k.poly(p["deep"], F(-half, y, -0.7), F(half, y, -0.7), F(half, y, d), F(-half, y, d))
            n = int(2 * half / 1.9)
            for i in range(n + 1):                                                                  # the fins
                s = -half + 2 * half * i / n
                for y0, y1 in ((LOW + 0.7, 9.9), (10.4, TOP - 0.4)):
                    k.poly(p["stone"], F(s - 0.14, y0, 0.2), F(s + 0.14, y0, 0.2), F(s + 0.14, y1, 0.2), F(s - 0.14, y1, 0.2))
                    for e in (-0.14, 0.14):
                        k.poly(p["deep"], F(s + e, y0, -0.7), F(s + e, y0, 0.2), F(s + e, y1, 0.2), F(s + e, y1, -0.7))
            n = max(2, int(2 * half / 11))
            for i in range(n + 1):                                                                  # the columns
                s = -half + 1.2 + (2 * half - 2.4) * i / n
                for t in (-0.65, 0.65):
                    k.pipe(p["stone"], [F(s + t, -1.5, -2.2), F(s + t, LOW - 0.4, -2.2)], 0.45, 4)
    # the roof and the floors' underside, side by side of the square
    for i in range(4):
        a, b, c, d = OUTER[i], OUTER[(i + 1) % 4], INNER[(i + 1) % 4], INNER[i]
        for y, m in ((TOP + 0.2, p["roof"]), (LOW - 0.4, p["deep"])):
            k.poly(m, *[(x, y, -n) for x, n in (a, b, c, d)])
    return k.node("sfu-quadrangle", 6.0)


BUILD = {"sfu-quadrangle": quadrangle}


if __name__ == "__main__":
    out = sys.argv[1]
    for name in sys.argv[2:]:
        reset()
        export(os.path.join(out, f"{name}.glb"), [BUILD[name]()])

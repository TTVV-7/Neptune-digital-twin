"""The great hotel on the cliff at Quebec for City Drive: brick wings round a court, round corner towers, steep
copper roofs and the tall middle tower.
  python quebec.py OUT id    ( x east, z south, metres; heading 90 in icon-places.js ) Shape from OpenStreetMap;
photos looked at only. No lettering."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit  # noqa: E402
from victoria import turret, walls  # noqa: E402

# the footprint, ( east, north )
RING = [(-61.3, 8.2), (-29.4, 24.3), (-19.3, 30.8), (-6.8, 36.5), (-2.6, 37.4), (19.4, 46.8), (23.5, 51.3), (29.3, 50.3), (31.6, 44.4),
        (49.4, 30.4), (58.1, 28.8), (60.9, 22.5), (57.3, 15.8), (60.1, 12.8), (59.7, -16.1), (51.6, -18.7), (45.3, -22.6), (46.3, -27.7),
        (41.0, -29.7), (25.3, -36.5), (13.7, -43.9), (-13.1, -55.1), (-36.0, -68.3), (-40.2, -69.7), (-60.3, -79.9), (-64.8, -79.9),
        (-60.9, -77.0), (-85.4, -30.9), (-71.8, -24.3), (-72.6, -22.6), (-54.1, -15.8), (-52.5, -9.6)]
TOWER = [(5.4, 24.6), (27.5, -19.2), (37.8, -14.0), (37.9, 8.8), (34.0, 15.8), (37.6, 17.5), (24.5, 28.4), (18.5, 30.1)]
WALL = 27.0


def roof(k, p, cx, cn, angle, length, width, y0, y1):
    """A steep hipped roof over a wing: its middle ( east, north ), its ridge's bearing from east."""
    a = math.radians(angle)
    ux, un, vx, vn = math.cos(a), math.sin(a), -math.sin(a), math.cos(a)

    def at(s, t, y):
        return (cx + ux * s + vx * t, y, -(cn + un * s + vn * t))

    L, W, inset = length / 2, width / 2, min(width * 0.4, length * 0.3)
    r0, r1 = at(-L + inset, 0, y1), at(L - inset, 0, y1)
    k.poly(p["roof"], at(-L, -W, y0), at(L, -W, y0), r1, r0)
    k.poly(p["roof"], at(L, W, y0), at(-L, W, y0), r0, r1)
    k.poly(p["roof"], at(-L, W, y0), at(-L, -W, y0), r0)
    k.poly(p["roof"], at(L, -W, y0), at(L, W, y0), r1)
    k.pipe(p["iron"], [r0, r1], 0.2, 4)
    for end in (r0, r1):
        k.pipe(p["iron"], [end, (end[0], end[1] + 3.0, end[2])], 0.12, 3)
    # dormers in two rows, and chimneys on the ridge
    for row, up in ((0.18, 2.2), (0.55, 1.6)):
        y = y0 + (y1 - y0) * row
        t = W * (1 - row) + 0.25
        for j in range(int((length - 2 * inset * row) / 5.0)):
            s = -L + inset * row + 2.8 + j * 5.0
            for side in (-1, 1):
                if row and j % 2:
                    continue
                k.box(p["stone"], (1.5, up, 1.5), (0, y, 0), lambda s_, h, d, s=s, t=t * side: at(s + s_, t + d, h))
                k.poly(p["roof"], at(s - 1.0, t * side + side * 0.8, y + up), at(s + 1.0, t * side + side * 0.8, y + up), at(s, t * side + side * 0.8, y + up + 1.6))
                k.poly(p["glass"], at(s - 0.45, t * side + side * 0.78, y + 0.3), at(s + 0.45, t * side + side * 0.78, y + 0.3),
                       at(s + 0.45, t * side + side * 0.78, y + up - 0.2), at(s - 0.45, t * side + side * 0.78, y + up - 0.2))
    for s in (-L * 0.35, L * 0.35):
        x, _, z = at(s, 1.6, 0)
        k.box(p["brick"], (1.7, 4.5, 1.2), (x, y1 - 3.0, z))
        k.box(p["stone"], (2.0, 0.4, 1.5), (x, y1 + 1.5, z))


def chateau():
    k = Kit()
    p = {"brick": mat("qc_brick", 0xA8614A, 0.93), "stone": mat("qc_stone", 0xC6BAA2, 0.9), "glass": mat("qc_glass", 0x333F4A, 0.3, 0.3),
         "roof": mat("qc_copper", 0x5D7767, 0.55, 0.25), "iron": mat("qc_iron", 0x43514A, 0.5, 0.5), "base": mat("qc_base", 0x8F877A, 0.95)}
    towers = dict(p, stone=p["brick"])
    walls(k, p, RING, WALL, 7, "brick")
    k.poly(p["base"], *[(x, WALL - 0.05, -n) for x, n in RING])
    pts = [(x, -n) for x, n in RING]
    for i, (ax, az) in enumerate(pts):
        bx, bz = pts[(i + 1) % len(pts)]
        k.poly(p["base"], (ax, -8.0, az), (bx, -8.0, bz), (bx, 0.02, bz), (ax, 0.02, az))
    for wing in ((-61.0, -47.0, -64.0, 56.0, 26.0, 42.0), (-13.0, -46.0, 26.0, 56.0, 20.0, 40.0), (26.0, -27.0, 26.0, 32.0, 22.0, 39.0),
                 (48.0, 1.0, 90.0, 34.0, 23.0, 40.0), (40.0, 31.0, -39.0, 34.0, 18.0, 38.0), (-19.0, 21.0, 26.0, 84.0, 18.0, 39.0),
                 (-56.0, -6.0, -64.0, 30.0, 17.0, 37.0)):
        cx, cn, angle, length, width, top = wing
        roof(k, p, cx, cn, angle, length, width, WALL + 0.1, top)
    # the tall tower
    walls(k, p, TOWER, 56.0, 15, "brick", 3.0)
    k.poly(p["base"], *[(x, 55.95, -n) for x, n in TOWER])
    roof(k, p, 22.0, 4.0, -63.0, 46.0, 25.0, 56.1, 78.0)
    for x, n in ((6.0, 24.3), (27.6, -18.8), (37.6, -13.8), (18.6, 29.8), (37.6, 9.0)):
        turret(k, towers, x, n, 2.6, 44.0, 60.0, 72.0)
    # the round towers at the corners, under tall copper points
    for x, n, r, top, tip in ((-21.0, 28.0, 5.0, 31.0, 45.0), (-3.6, 35.5, 3.2, 30.0, 41.0), (54.5, 23.0, 6.4, 33.0, 49.0), (43.0, -25.5, 4.6, 31.0, 44.0),
                              (-38.0, -67.0, 3.4, 30.0, 41.0), (-61.0, -78.0, 4.4, 32.0, 47.0), (-55.0, -12.0, 2.8, 29.0, 39.0), (26.0, 47.0, 4.6, 30.0, 43.0)):
        turret(k, towers, x, n, r, -4.0, top, tip)
    return k.node("quebec-chateau", 3.0, ground=False)


if __name__ == "__main__":
    out = sys.argv[1]
    for name in sys.argv[2:]:
        reset()
        export(os.path.join(out, name + ".glb"), [chateau()])

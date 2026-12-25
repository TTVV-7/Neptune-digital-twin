"""The old trading fort at Fort Langley for City Drive: the log palisade, two corner bastions and the gate. The map
already draws the houses inside it.
  python langley.py OUT id    ( x east, z south, metres; heading 90 in icon-places.js ) The wall's line from
OpenStreetMap; photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit  # noqa: E402

# the palisade, ( east, north )
LINE = [(-3, 61), (-43, 10), (-53, 18), (-107, -50), (-76, -77), (-65, -88), (-24, -57), (60, 45), (12, 76), (0, 63)]
GATE = 6          # the stretch from LINE[ GATE ] that has the gate in its middle
SINK = -5.0       # the logs run into the ground, which falls away on the river side


def fort():
    k = Kit()
    p = {"log": mat("fl_log", 0x8A6A48, 0.95), "log2": mat("fl_log2", 0x75573A, 0.97), "board": mat("fl_board", 0x9C8262, 0.93),
         "roof": mat("fl_shingle", 0x5B4C40, 0.92), "dark": mat("fl_dark", 0x2B231C, 0.98)}

    def log(x, z, tx, tz, h, m):
        r = 0.23
        nx, nz = -tz, tx
        a, b, c, d = [(x + tx * s * r + nx * t * r, z + tz * s * r + nz * t * r) for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        for (px, pz), (qx, qz) in ((a, b), (b, c), (c, d), (d, a)):
            k.poly(p[m], (px, SINK, pz), (qx, SINK, qz), (qx, h, qz), (px, h, pz))
            k.poly(p[m], (px, h, pz), (qx, h, qz), (x, h + 0.55, z))

    pts = [(x, -n) for x, n in LINE]
    for i, (ax, az) in enumerate(pts):
        bx, bz = pts[(i + 1) % len(pts)]
        L = math.hypot(bx - ax, bz - az)
        tx, tz = (bx - ax) / L, (bz - az) / L
        count = int(L / 0.48)
        for j in range(count):
            s = L * (j + 0.5) / count
            if i == GATE and abs(s - L / 2) < 2.8:
                continue
            log(ax + tx * s, az + tz * s, tx, tz, 4.3 + (j * 7 % 5) * 0.06, "log" if (j * 3 + i) % 4 else "log2")
        k.pipe(p["board"], [(ax, 3.2, az), (bx, 3.2, bz)], 0.12, 4)
        if i == GATE:
            mx, mz = ax + tx * L / 2, az + tz * L / 2
            for off in (-3.0, 3.0):
                k.box(p["log2"], (0.7, 5.6 - SINK, 0.7), (mx + tx * off, SINK, mz + tz * off))
            k.pipe(p["log2"], [(mx - tx * 3.4, 5.4, mz - tz * 3.4), (mx + tx * 3.4, 5.4, mz + tz * 3.4)], 0.28, 4)
            # the two leaves stand open
            for off, turn in ((-2.6, 1), (2.6, -1)):
                hx, hz = mx + tx * off, mz + tz * off
                ex, ez = hx + tz * 2.6, hz - tx * 2.6
                k.poly(p["board"], (hx, 0.2, hz), (ex, 0.2, ez), (ex, 3.9, ez), (hx, 3.9, hz))
    # two bastions: a two-storey blockhouse standing out from a corner, under a shingled point
    for x, n in ((13.0, 76.5), (-106.0, -50.0)):
        z = -n
        k.box(p["log2"], (6.4, 3.6 - SINK, 6.4), (x, SINK, z))
        k.box(p["board"], (7.2, 3.4, 7.2), (x, 3.6, z))
        for y in (0.9, 1.8, 2.7):
            k.box(p["log"], (6.55, 0.18, 6.55), (x, y, z))
        for dx, dz in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            for off in (-1.6, 1.6):
                k.box(p["dark"], (0.7 if dz else 0.14, 0.7, 0.7 if dx else 0.14), (x + dx * 3.6 - dz * off, 4.9, z + dz * 3.6 + dx * off))
        e, top = 4.3, (x, 10.6, z)
        corners = [(x - e, 6.9, z - e), (x + e, 6.9, z - e), (x + e, 6.9, z + e), (x - e, 6.9, z + e)]
        for i in range(4):
            k.poly(p["roof"], corners[i], corners[(i + 1) % 4], top)
        k.poly(p["dark"], *corners)
    return k.node("langley-fort", 3.0, ground=False)


if __name__ == "__main__":
    out = sys.argv[1]
    for name in sys.argv[2:]:
        reset()
        export(os.path.join(out, name + ".glb"), [fort()])

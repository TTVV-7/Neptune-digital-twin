"""The museum on the cliff at UBC for City Drive: the great hall's concrete posts and beams stepping up toward
the sea with glass between them, the low galleries behind and the rotunda. The carved poles are left out.
  python ubc.py OUT id    ( x out to the east side, z south, metres; heading 112 in icon-places.js ) Shape from
OpenStreetMap; photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit  # noqa: E402

# the footprint, ( east, north ) turned square to the building
RING = [(-45.8, -56.0), (-45.8, -53.4), (-49.3, -53.4), (-49.3, -49.2), (-52.7, -49.2), (-52.7, -45.0), (-56.5, -45.1), (-56.5, -41.6),
        (-59.7, -41.6), (-59.7, -38.2), (-62.6, -38.2), (-62.7, -19.2), (-59.8, -19.2), (-59.8, -15.5), (-56.3, -15.5), (-56.3, -11.5),
        (-53.3, -11.5), (-53.3, -7.7), (-50.8, -7.7), (-50.8, 29.8), (-43.8, 29.8), (-43.8, 46.2), (-32.4, 46.3), (-32.4, 37.5),
        (-28.3, 37.5), (-28.3, 54.0), (-6.4, 54.0), (-6.4, 71.1), (14.6, 71.1), (14.6, 82.6), (35.0, 82.6), (35.1, -6.2), (11.5, -6.3),
        (11.6, -32.7), (2.3, -32.7), (2.3, -59.7), (-26.2, -59.7), (-26.2, -55.9)]
LOW = 5.6


def museum():
    k = Kit()
    p = {"conc": mat("moa_concrete", 0xB9B4A8, 0.92), "dark": mat("moa_shade", 0x8D897F, 0.96), "glass": mat("moa_glass", 0x93B4C6, 0.12, 0.2),
         "frame": mat("moa_frame", 0x4A4F52, 0.5, 0.5), "roof": mat("moa_roof", 0x8F8C84, 0.97)}
    pts = [(x, -n) for x, n in RING]
    for i, (ax, az) in enumerate(pts):
        bx, bz = pts[(i + 1) % len(pts)]
        k.poly(p["conc"], (ax, 0, az), (bx, 0, bz), (bx, LOW, bz), (ax, LOW, az))
        k.pipe(p["dark"], [(ax, LOW + 0.2, az), (bx, LOW + 0.2, bz)], 0.3, 4)
    k.poly(p["roof"], *[(x, LOW, z) for x, z in pts])
    # the great hall: pairs of square columns and a beam across each pair, taller toward the sea
    left, right = -30.0, -4.0
    frames = [(18.0, 9.0), (25.0, 10.5), (32.0, 12.0), (39.0, 13.5), (46.0, 15.0), (54.6, 16.5)]
    for i, (n, h) in enumerate(frames):
        z = -n
        for x in (left, right):
            for off in (-0.85, 0.85):
                k.box(p["conc"], (1.1, h, 0.7), (x, 0, z + off))
        for off in (-0.75, 0.75):
            k.box(p["conc"], (right - left + 8.0, 1.5, 0.75), ((left + right) / 2, h - 0.4, z + off))
        if i == 0:
            continue
        pn, ph = frames[i - 1]
        # glass between this frame and the one before: the two sides and a flat glazed roof at the lower height
        for x in (left + 0.3, right - 0.3):
            k.poly(p["glass"], (x, 0.4, -pn), (x, 0.4, z), (x, ph - 0.5, z), (x, ph - 0.5, -pn))
            for t in (0.33, 0.67):
                zz = -pn + (z + pn) * t
                k.box(p["frame"], (0.12, ph - 0.9, 0.12), (x, 0.4, zz))
            k.box(p["frame"], (0.12, 0.14, n - pn), (x, ph * 0.55, -(pn + n) / 2))
        k.poly(p["glass"], (left, ph - 0.4, -pn), (right, ph - 0.4, -pn), (right, ph - 0.4, z), (left, ph - 0.4, z))
        k.poly(p["glass"], (left, ph - 0.4, z), (right, ph - 0.4, z), (right, h - 0.4, z), (left, h - 0.4, z))
    # the tall glass wall that looks out to sea
    n, h = frames[-1]
    k.poly(p["glass"], (left, 0.4, -n + 0.1), (right, 0.4, -n + 0.1), (right, h - 0.6, -n + 0.1), (left, h - 0.6, -n + 0.1))
    for i in range(1, 9):
        x = left + (right - left) * i / 9
        k.box(p["frame"], (0.14, h - 1.0, 0.14), (x, 0.4, -n))
    for y in (4.2, 8.2, 12.2):
        k.box(p["frame"], (right - left, 0.14, 0.14), ((left + right) / 2, y, -n))
    k.poly(p["glass"], (left, 0.4, -frames[0][0]), (right, 0.4, -frames[0][0]), (right, frames[0][1] - 0.5, -frames[0][0]), (left, frames[0][1] - 0.5, -frames[0][0]))
    # smaller frames down the ramp on the west side
    for i in range(6):
        n, x = -36.0 + i * 7.0, -57.0 + max(0, i - 3) * 2.6
        for off in (-0.6, 0.6):
            k.box(p["conc"], (0.8, 7.0 + i * 0.35, 0.5), (x - 4.0, 0, -n + off))
            k.box(p["conc"], (12.0, 0.9, 0.5), (x + 1.0, 6.4 + i * 0.35, -n + off))
    # the round gallery's domed roof with its skylight, and long skylights over the newer wing
    k.turned(p["conc"], [(10.5, LOW), (10.5, LOW + 2.0), (9.6, LOW + 2.3), (4.0, LOW + 3.0), (3.6, LOW + 3.0)], 24, (8.0, 0, -22.0 + 34.0), angle=30)
    k.turned(p["glass"], [(3.6, LOW + 3.0), (2.0, LOW + 3.7), (0.05, LOW + 3.9)], 24, (8.0, 0, -22.0 + 34.0), angle=30)
    for n in (24.0, 36.0, 48.0, 60.0):
        k.box(p["glass"], (20.0, 0.7, 3.0), (20.0, LOW, -n))
        k.box(p["conc"], (21.0, 0.35, 0.5), (20.0, LOW + 0.7, -n))
    # the galleries step up in a few flat boxes with a band of windows under each roof
    for x0, x1, n0, n1, h in ((-26.0, 1.0, -55.0, -34.0, 2.4), (-44.0, -14.0, -30.0, -8.0, 3.2), (-12.0, 9.0, -26.0, -4.0, 1.8), (-46.0, -34.0, 0.0, 24.0, 2.0), (-2.0, 28.0, -2.0, 14.0, 2.6)):
        cx, cz, w, d = (x0 + x1) / 2, -(n0 + n1) / 2, x1 - x0, n1 - n0
        k.box(p["glass"], (w - 0.6, h - 0.6, d - 0.6), (cx, LOW, cz))
        k.box(p["conc"], (w + 1.6, 0.7, d + 1.6), (cx, LOW + h - 0.6, cz))
        for x in (x0 + 0.4, x1 - 0.4):
            for t in range(5):
                k.box(p["conc"], (0.7, h - 0.6, 0.7), (x, LOW, -(n0 + 0.4 + (d - 0.8) * t / 4)))
    return k.node("ubc-museum", 3.0, ground=False)


if __name__ == "__main__":
    out = sys.argv[1]
    for name in sys.argv[2:]:
        reset()
        export(os.path.join(out, name + ".glb"), [museum()])
